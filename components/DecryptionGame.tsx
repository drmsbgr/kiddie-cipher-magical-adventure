import React, { useState, useEffect } from 'react';
import { AppScreen, GameState, PuzzleData, Character } from '../types';
import { generatePuzzle, speakText } from '../services/geminiService';

interface DecryptionGameProps {
  onBack: () => void;
  savedCharacters: Character[];
}

const DecryptionGame: React.FC<DecryptionGameProps> = ({ onBack, savedCharacters }) => {
  const [gameState, setGameState] = useState<GameState>(GameState.LOADING);
  const [puzzle, setPuzzle] = useState<PuzzleData | null>(null);
  const [feedback, setFeedback] = useState<string>('');
  const [userInput, setUserInput] = useState<string>('');
  
  // Mapping from generic puzzle icons (e.g. 🍎) to user's character image URLs
  const [iconMap, setIconMap] = useState<Record<string, string>>({});

  useEffect(() => {
    loadPuzzle();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const playSound = (type: 'success' | 'error' | 'click') => {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    if (type === 'success') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(500, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1000, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
      osc.start();
      osc.stop(ctx.currentTime + 0.5);
    } else if (type === 'error') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(200, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(100, ctx.currentTime + 0.2);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.01, ctx.currentTime + 0.3);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    } else {
      // Click
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, ctx.currentTime);
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.01, ctx.currentTime + 0.1);
      osc.start();
      osc.stop(ctx.currentTime + 0.1);
    }
  };

  const loadPuzzle = async () => {
    setGameState(GameState.LOADING);
    setFeedback('');
    setUserInput('');
    setPuzzle(null);
    setIconMap({});

    const data = await generatePuzzle();
    
    // Extract unique icons from the generated puzzle clues and target
    const puzzleIcons = new Set<string>();
    data.clues.forEach((c: any) => c.sequence.forEach((icon: string) => puzzleIcons.add(icon)));
    data.target.sequence.forEach((icon: string) => puzzleIcons.add(icon));
    
    const uniqueIcons = Array.from(puzzleIcons);
    
    // Logic to replace icons with saved characters if we have enough
    if (savedCharacters.length >= uniqueIcons.length && savedCharacters.length > 0) {
       const shuffledChars = [...savedCharacters].sort(() => 0.5 - Math.random());
       
       const newMap: Record<string, string> = {};
       uniqueIcons.forEach((icon, index) => {
           // Cycle through chars if fewer than icons, though check above suggests we have enough or we reuse
           const char = shuffledChars[index % shuffledChars.length];
           newMap[icon] = char.imageUrl;
       });
       setIconMap(newMap);
    } else if (savedCharacters.length > 0) {
        // Partial replacement or reuse if fewer saved chars
       const shuffledChars = [...savedCharacters].sort(() => 0.5 - Math.random());
       const newMap: Record<string, string> = {};
       uniqueIcons.forEach((icon, index) => {
           const char = shuffledChars[index % shuffledChars.length];
           newMap[icon] = char.imageUrl;
       });
       setIconMap(newMap);
    }

    setPuzzle(data);
    setGameState(GameState.PLAYING);
  };

  const handleInput = (num: number) => {
    playSound('click');
    if (gameState !== GameState.PLAYING) return;
    if (userInput.length >= 6) return; // Limit length
    setUserInput(prev => prev + num.toString());
  };

  const handleBackspace = () => {
    playSound('click');
    setUserInput(prev => prev.slice(0, -1));
  };

  const checkAnswer = async () => {
    if (!puzzle) return;
    if (userInput === puzzle.target.answer.toString()) {
      playSound('success');
      setFeedback('🎉 HARİKA! ŞİFRE ÇÖZÜLDÜ!');
      setGameState(GameState.SUCCESS);
      await speakText("Tebrikler! Şifreyi başarıyla çözdün. Harikasın!");
    } else {
      playSound('error');
      setFeedback('❌ Hata! Tekrar dene.');
      setUserInput('');
      setTimeout(() => setFeedback(''), 1500);
    }
  };

  // Helper to render an icon or its replaced character image
  const renderIcon = (iconStr: string, sizeClass: string = "w-16 h-16") => {
    if (iconMap[iconStr]) {
      return (
        <img 
          src={iconMap[iconStr]} 
          alt="char" 
          className={`${sizeClass} object-contain inline-block mx-1 drop-shadow-md bg-white rounded-lg p-1 border border-purple-200`}
        />
      );
    }
    return <span className="text-4xl md:text-5xl mx-1">{iconStr}</span>;
  };

  if (gameState === GameState.LOADING) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-purple-50">
        <div className="animate-spin text-6xl">🤔</div>
        <p className="mt-4 text-2xl font-bold text-purple-400">Şifre Hazırlanıyor...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-purple-50 p-4 flex flex-col relative">
      <button 
        onClick={onBack}
        className="absolute top-4 left-4 bg-white px-4 py-2 rounded-full font-bold shadow-md text-purple-500 hover:bg-purple-100 z-10"
      >
        ⬅ Geri
      </button>

      <div className="max-w-4xl mx-auto w-full mt-12 flex-1 flex flex-col items-center">
        <h2 className="text-3xl md:text-4xl font-bold text-purple-600 mb-6 text-center">
          Şifreyi Çöz
        </h2>

        <div className="flex flex-col lg:flex-row gap-6 w-full items-start justify-center">
          {/* Clues Panel */}
          <div className="bg-white rounded-3xl p-6 shadow-xl w-full lg:w-3/5 space-y-4">
            <h3 className="text-xl text-purple-400 font-bold uppercase tracking-wider mb-2 text-center">İpuçları</h3>
            <div className="space-y-4">
              {puzzle?.clues.map((clue, idx) => (
                <div key={idx} className="flex flex-wrap items-center justify-between border-b pb-2 last:border-0 bg-purple-50 p-2 rounded-xl">
                  <div className="flex items-center">
                     {clue.sequence.map((icon, i) => (
                        <div key={i}>{renderIcon(icon, "w-12 h-12")}</div>
                     ))}
                  </div>
                  <div className="flex items-center">
                    <span className="text-purple-300 mx-2 text-2xl">➡</span>
                    <span className="font-bold text-purple-500 text-4xl tracking-widest">{clue.answer}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Question & Input Panel */}
          <div className="w-full lg:w-2/5 flex flex-col gap-4">
             {/* Question */}
            <div className="bg-purple-200 rounded-3xl p-6 shadow-inner w-full text-center">
              <h3 className="text-xl text-purple-700 font-bold uppercase tracking-wider mb-4">Bu şifre ne?</h3>
              <div className="flex items-center justify-center mb-2 flex-wrap bg-purple-100 rounded-xl p-4 border-2 border-purple-300">
                  {puzzle?.target.sequence?.map((icon, i) => (
                    <div key={i}>{renderIcon(icon, "w-16 h-16")}</div>
                  ))}
              </div>
              <div className="text-center mt-2">
                <span className="text-2xl text-purple-400 font-bold">⬇</span>
              </div>
              <div className="bg-white h-16 rounded-xl flex items-center justify-center text-4xl font-bold text-purple-600 shadow-md mt-2 tracking-widest">
                 {userInput || "?"}
              </div>
            </div>

            {/* Numpad */}
            <div className="grid grid-cols-3 gap-3">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                <button
                  key={num}
                  onClick={() => handleInput(num)}
                  className="bg-white hover:bg-purple-50 text-purple-500 font-bold text-3xl py-4 rounded-xl shadow-md border-b-4 border-purple-100 active:border-b-0 active:translate-y-1 transition-all"
                >
                  {num}
                </button>
              ))}
               <button
                  onClick={handleBackspace}
                  className="bg-red-100 hover:bg-red-200 text-red-500 font-bold text-2xl py-4 rounded-xl shadow-md border-b-4 border-red-200 active:border-b-0 active:translate-y-1 transition-all"
                >
                  Sil
                </button>
                <button
                  onClick={() => handleInput(0)}
                  className="bg-white hover:bg-purple-50 text-purple-500 font-bold text-3xl py-4 rounded-xl shadow-md border-b-4 border-purple-100 active:border-b-0 active:translate-y-1 transition-all"
                >
                  0
                </button>
                <button
                  onClick={checkAnswer}
                  className="bg-green-400 hover:bg-green-500 text-white font-bold text-2xl py-4 rounded-xl shadow-md border-b-4 border-green-600 active:border-b-0 active:translate-y-1 transition-all"
                >
                  OK
                </button>
            </div>
          </div>
        </div>

        {/* Feedback */}
        {feedback && (
          <div className={`mt-6 text-3xl font-bold text-center ${gameState === GameState.SUCCESS ? 'text-green-500 animate-bounce' : 'text-red-400'}`}>
            {feedback}
          </div>
        )}

        {gameState === GameState.SUCCESS && (
          <button
            onClick={loadPuzzle}
            className="mt-6 bg-yellow-400 text-white px-8 py-3 rounded-full font-bold text-xl shadow-lg hover:bg-yellow-500 transition-colors w-full md:w-auto"
          >
            Sonraki Şifre ➡
          </button>
        )}
      </div>
    </div>
  );
};

export default DecryptionGame;