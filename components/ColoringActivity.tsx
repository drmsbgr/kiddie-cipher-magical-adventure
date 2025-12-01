import React, { useState, useRef, useEffect } from 'react';
import { generateImage, generatePuzzle, speakText } from '../services/geminiService';
import { PuzzleData, Character } from '../types';

interface ColoringActivityProps {
  onBack: () => void;
  savedCharacters: Character[];
}

type Step = 'INPUT' | 'PUZZLE' | 'COLORING' | 'FINISHED';

const ColoringActivity: React.FC<ColoringActivityProps> = ({ onBack, savedCharacters }) => {
  const [step, setStep] = useState<Step>('INPUT');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [imageData, setImageData] = useState<string | null>(null);
  const [processedOverlay, setProcessedOverlay] = useState<string | null>(null);
  const [finalComposite, setFinalComposite] = useState<string | null>(null);
  
  // Puzzle State
  const [puzzle, setPuzzle] = useState<PuzzleData | null>(null);
  const [userInput, setUserInput] = useState<string>('');
  const [puzzleFeedback, setPuzzleFeedback] = useState('');
  const [iconMap, setIconMap] = useState<Record<string, string>>({});

  // Canvas State
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [color, setColor] = useState('#FF0000');
  const [isPainting, setIsPainting] = useState(false);

  // Helper to convert white background to transparent
  const processLineArt = (base64: string): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) { resolve(base64); return; }
        
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;
        
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          // Simple threshold for white to make it transparent
          if (r > 200 && g > 200 && b > 200) {
            data[i + 3] = 0; 
          }
        }
        
        ctx.putImageData(imageData, 0, 0);
        resolve(canvas.toDataURL());
      };
      img.src = base64;
    });
  };

  // 1. Generate Image
  const handleGenerate = async () => {
    if (!description.trim()) return;
    setLoading(true);
    setIconMap({});
    setUserInput('');
    setProcessedOverlay(null);
    setFinalComposite(null);
    
    // Parallel: Generate Image AND Puzzle
    const [imgUrl, puzzleData] = await Promise.all([
      generateImage(description, true), // true = line art
      generatePuzzle()
    ]);

    if (imgUrl && puzzleData) {
      setImageData(imgUrl);
      const transparentOverlay = await processLineArt(imgUrl);
      setProcessedOverlay(transparentOverlay);
      
      // Logic to replace icons with saved characters if we have enough
      const puzzleIcons = new Set<string>();
      puzzleData.clues.forEach((c: any) => c.sequence.forEach((icon: string) => puzzleIcons.add(icon)));
      puzzleData.target.sequence.forEach((icon: string) => puzzleIcons.add(icon));
      
      const uniqueIcons = Array.from(puzzleIcons);
      
      if (savedCharacters.length > 0) {
         const shuffledChars = [...savedCharacters].sort(() => 0.5 - Math.random());
         const newMap: Record<string, string> = {};
         uniqueIcons.forEach((icon, index) => {
            const char = shuffledChars[index % shuffledChars.length];
            newMap[icon] = char.imageUrl;
         });
         setIconMap(newMap);
      }

      setPuzzle(puzzleData);
      setStep('PUZZLE');
    }
    setLoading(false);
  };

  // Helper to render an icon or its replaced character image
  const renderIcon = (iconStr: string, sizeClass: string = "w-12 h-12") => {
    if (iconMap[iconStr]) {
      return (
        <img 
          src={iconMap[iconStr]} 
          alt="char" 
          className={`${sizeClass} object-contain inline-block mx-1 drop-shadow-sm bg-white rounded p-1 border border-purple-100`}
        />
      );
    }
    return <span className="text-3xl mx-1">{iconStr}</span>;
  };

  // 2. Solve Puzzle
  const handleInput = (num: number) => {
    if (userInput.length >= 6) return;
    setUserInput(prev => prev + num.toString());
  };

  const handleBackspace = () => setUserInput(prev => prev.slice(0, -1));

  const checkAnswer = () => {
    if (!puzzle) return;
    if (userInput === puzzle.target.answer.toString()) {
       setPuzzleFeedback('Açıldı! 🔓');
       setTimeout(() => setStep('COLORING'), 800);
    } else {
       setPuzzleFeedback('Yanlış Kod 🔒');
       setUserInput('');
       setTimeout(() => setPuzzleFeedback(''), 1000);
    }
  };

  // 3. Coloring Logic
  const startPaint = (e: React.MouseEvent | React.TouchEvent) => {
    setIsPainting(true);
    paint(e);
  };

  const endPaint = () => {
    setIsPainting(false);
    const ctx = canvasRef.current?.getContext('2d');
    if(ctx) ctx.beginPath(); // Reset path
  };

  const paint = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isPainting || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    // Calculate scale in case canvas is resized via CSS
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    let clientX, clientY;

    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = (e as React.MouseEvent).clientX;
      clientY = (e as React.MouseEvent).clientY;
    }

    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;

    ctx.lineWidth = 20;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = color;
    
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  // 4. Finish
  const handleFinish = async () => {
    // create a composite image for display
    if (canvasRef.current && processedOverlay) {
       const canvas = canvasRef.current;
       const tempCanvas = document.createElement('canvas');
       tempCanvas.width = canvas.width;
       tempCanvas.height = canvas.height;
       const ctx = tempCanvas.getContext('2d');
       
       if (ctx) {
         // Draw coloring first
         ctx.drawImage(canvas, 0, 0);
         // Draw outlines on top
         const img = new Image();
         img.src = processedOverlay;
         await new Promise(r => img.onload = r);
         // Draw overlay scaled to fit (assuming standard square gen)
         const scale = Math.min(canvas.width / img.width, canvas.height / img.height);
         const x = (canvas.width / 2) - (img.width / 2) * scale;
         const y = (canvas.height / 2) - (img.height / 2) * scale;
         ctx.drawImage(img, x, y, img.width * scale, img.height * scale);
         
         setFinalComposite(tempCanvas.toDataURL());
       }
    }
    
    setStep('FINISHED');
    await speakText(`Harika bir iş çıkardın! ${description} çok güzel görünüyor.`);
  };

  return (
    <div className="min-h-screen bg-green-50 p-4 flex flex-col items-center relative">
       <button 
        onClick={onBack}
        className="absolute top-4 left-4 bg-white px-4 py-2 rounded-full font-bold shadow-md text-green-600 hover:bg-green-100 z-10"
      >
        ⬅ Geri
      </button>

      {/* --- INPUT STEP --- */}
      {step === 'INPUT' && (
        <div className="w-full max-w-2xl mt-20 flex flex-col items-center">
           <h2 className="text-4xl font-bold text-green-600 mb-8 text-center">Ne Boyayalım?</h2>
           <input 
             type="text" 
             value={description}
             onChange={(e) => setDescription(e.target.value)}
             placeholder="Örn: Uçan bir kedi..."
             className="w-full p-6 text-2xl rounded-2xl border-4 border-green-200 focus:border-green-400 outline-none shadow-sm mb-8"
           />
           <button 
             onClick={handleGenerate}
             disabled={loading || !description}
             className="bg-green-500 text-white text-2xl font-bold py-4 px-12 rounded-full shadow-lg hover:bg-green-600 transition-all active:scale-95 disabled:opacity-50"
           >
             {loading ? 'Düşünüyorum... 🖍️' : 'Başla! 🚀'}
           </button>
        </div>
      )}

      {/* --- PUZZLE STEP (LOCK) --- */}
      {step === 'PUZZLE' && puzzle && (
        <div className="w-full max-w-4xl mt-12 flex flex-col items-center">
           <h2 className="text-3xl font-bold text-purple-500 mb-6 text-center">Boyamayı Açmak İçin Şifreyi Çöz!</h2>
           
           <div className="flex flex-col md:flex-row gap-6 w-full justify-center">
             {/* Clues */}
             <div className="bg-white p-4 rounded-2xl shadow-md space-y-2">
                <h3 className="text-center font-bold text-gray-400">İPUÇLARI</h3>
                {puzzle.clues.map((clue, idx) => (
                   <div key={idx} className="flex items-center justify-between border-b pb-1 gap-4">
                      <div className="flex">
                        {clue.sequence.map((icon, i) => (
                          <div key={i}>{renderIcon(icon, "w-10 h-10")}</div>
                        ))}
                      </div>
                      <div className="font-bold text-2xl text-purple-600 tracking-widest">= {clue.answer}</div>
                   </div>
                ))}
             </div>

             {/* Question & Keypad */}
             <div className="flex flex-col items-center">
                <div className="text-5xl flex gap-2 p-4 bg-purple-50 rounded-xl items-center mb-4 border-2 border-purple-200">
                    {puzzle.target.sequence?.map((icon, i) => (
                      <div key={i}>{renderIcon(icon, "w-12 h-12")}</div>
                    ))}
                    <span className="text-purple-400">⬇</span>
                </div>
                
                <div className="bg-white w-full h-16 mb-4 rounded-xl flex items-center justify-center text-3xl font-bold text-purple-600 shadow-inner tracking-widest">
                   {userInput || "?"}
                </div>

                <div className="grid grid-cols-3 gap-2">
                   {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => (
                      <button key={n} onClick={() => handleInput(n)} className="w-16 h-16 bg-purple-100 rounded-xl text-2xl font-bold text-purple-600 shadow-sm active:scale-95">
                        {n}
                      </button>
                   ))}
                   <button onClick={handleBackspace} className="bg-red-100 text-red-500 font-bold rounded-xl shadow-sm active:scale-95">Sil</button>
                   <button onClick={() => handleInput(0)} className="bg-purple-100 text-purple-600 text-2xl font-bold rounded-xl shadow-sm active:scale-95">0</button>
                   <button onClick={checkAnswer} className="bg-green-500 text-white font-bold rounded-xl shadow-sm active:scale-95">OK</button>
                </div>
                {puzzleFeedback && <div className="mt-4 text-xl font-bold text-purple-600">{puzzleFeedback}</div>}
             </div>
           </div>
        </div>
      )}

      {/* --- COLORING STEP --- */}
      {step === 'COLORING' && processedOverlay && (
        <div className="flex flex-col items-center w-full max-w-5xl mt-8">
           <h2 className="text-3xl font-bold text-green-600 mb-4">Boyama Zamanı! 🖌️</h2>
           
           <div className="flex flex-col md:flex-row gap-4 w-full justify-center">
             {/* Palette */}
             <div className="flex md:flex-col gap-2 bg-white p-4 rounded-2xl shadow-md h-fit overflow-x-auto w-full md:w-auto">
                {['#FF0000', '#FFA500', '#FFFF00', '#008000', '#0000FF', '#4B0082', '#EE82EE', '#8B4513', '#000000', '#FFFFFF'].map(c => (
                  <button
                    key={c}
                    onClick={() => setColor(c)}
                    style={{backgroundColor: c}}
                    className={`flex-shrink-0 w-10 h-10 rounded-full border-4 ${color === c ? 'border-gray-400 scale-110' : 'border-transparent'} shadow-sm`}
                  />
                ))}
             </div>

             {/* Canvas Area */}
             <div className="relative border-4 border-green-200 rounded-xl shadow-lg bg-white overflow-hidden w-[350px] h-[350px] md:w-[600px] md:h-[600px]">
                {/* 1. Painting Canvas (Bottom Layer) */}
                <canvas 
                  ref={canvasRef}
                  width={600}
                  height={600}
                  className="absolute top-0 left-0 w-full h-full touch-none cursor-crosshair z-0"
                  onMouseDown={startPaint}
                  onMouseUp={endPaint}
                  onMouseLeave={endPaint}
                  onMouseMove={paint}
                  onTouchStart={startPaint}
                  onTouchEnd={endPaint}
                  onTouchMove={paint}
                />
                
                {/* 2. Line Art Overlay (Top Layer) */}
                <img 
                  src={processedOverlay} 
                  alt="overlay" 
                  className="absolute top-0 left-0 w-full h-full object-contain pointer-events-none z-10 select-none"
                />
             </div>
           </div>
           
           <button 
             onClick={handleFinish}
             className="mt-6 bg-yellow-400 text-white font-bold text-xl px-12 py-3 rounded-full shadow-lg hover:bg-yellow-500 transition-transform hover:scale-105"
           >
             Bitir! 🌟
           </button>
        </div>
      )}

      {/* --- FINISHED STEP --- */}
      {step === 'FINISHED' && (
        <div className="flex flex-col items-center mt-12 text-center px-4">
           <div className="text-6xl mb-4">🎉</div>
           <h2 className="text-4xl font-bold text-green-600 mb-6">Harika İş!</h2>
           
           {/* Show Final Artwork */}
           {finalComposite && (
             <div className="bg-white p-2 rounded-xl shadow-2xl border-4 border-yellow-300 mb-8 transform rotate-1 hover:rotate-0 transition-transform duration-500">
                <img src={finalComposite} alt="My Art" className="w-[300px] md:w-[450px] h-auto rounded-lg" />
             </div>
           )}

           <button 
             onClick={() => {
               setStep('INPUT'); 
               setDescription('');
               setImageData(null);
               setProcessedOverlay(null);
               setFinalComposite(null);
               setPuzzle(null);
             }}
             className="bg-blue-400 text-white font-bold px-8 py-3 rounded-full shadow-lg hover:bg-blue-500"
           >
             Tekrar Oyna 🔄
           </button>
        </div>
      )}

    </div>
  );
};

export default ColoringActivity;