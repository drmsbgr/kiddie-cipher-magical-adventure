import React, { useState, useRef, useEffect } from 'react';
import { Character } from '../types';
import { generateStory, getTTSAudio } from '../services/geminiService';

interface StoryModeProps {
  onBack: () => void;
  savedCharacters: Character[];
}

const StoryMode: React.FC<StoryModeProps> = ({ onBack, savedCharacters }) => {
  const [selectedChars, setSelectedChars] = useState<Character[]>([]);
  const [story, setStory] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [audioState, setAudioState] = useState<'idle' | 'playing' | 'paused'>('idle');

  // Audio Refs
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioBufferRef = useRef<AudioBuffer | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const startTimeRef = useRef<number>(0);
  const pausedTimeRef = useRef<number>(0);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopAudio();
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, []);

  const toggleChar = (char: Character) => {
    if (selectedChars.find(c => c.id === char.id)) {
      setSelectedChars(prev => prev.filter(c => c.id !== char.id));
    } else {
      setSelectedChars(prev => [...prev, char]);
    }
  };

  const handleCreateStory = async () => {
    if (selectedChars.length === 0) return;
    setLoading(true);
    setStory('');
    stopAudio();
    audioBufferRef.current = null;

    const names = selectedChars.map(c => c.name);
    const text = await generateStory(names);
    setStory(text);
    
    // Pre-fetch audio
    const buffer = await getTTSAudio(text);
    audioBufferRef.current = buffer;
    
    setLoading(false);
  };

  const initAudioContext = () => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({sampleRate: 24000});
    }
    if (audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume();
    }
  };

  const playAudio = () => {
    if (!audioBufferRef.current) return;
    initAudioContext();
    const ctx = audioContextRef.current!;

    // Create new source
    const source = ctx.createBufferSource();
    source.buffer = audioBufferRef.current;
    source.connect(ctx.destination);
    
    // Start from saved time
    const offset = pausedTimeRef.current;
    source.start(0, offset);
    
    startTimeRef.current = ctx.currentTime - offset;
    sourceNodeRef.current = source;
    
    source.onended = () => {
      // Basic check to see if it ended naturally or stopped manually
      if (audioContextRef.current?.currentTime && 
          audioContextRef.current.currentTime - startTimeRef.current >= audioBufferRef.current!.duration - 0.5) {
        setAudioState('idle');
        pausedTimeRef.current = 0;
      }
    };

    setAudioState('playing');
  };

  const pauseAudio = () => {
    if (sourceNodeRef.current && audioContextRef.current) {
      sourceNodeRef.current.stop();
      sourceNodeRef.current = null;
      pausedTimeRef.current = audioContextRef.current.currentTime - startTimeRef.current;
      setAudioState('paused');
    }
  };

  const stopAudio = () => {
    if (sourceNodeRef.current) {
      sourceNodeRef.current.stop();
      sourceNodeRef.current = null;
    }
    pausedTimeRef.current = 0;
    setAudioState('idle');
  };

  return (
    <div className="min-h-screen bg-yellow-50 p-4 flex flex-col items-center relative">
      <button 
        onClick={onBack}
        className="absolute top-4 left-4 bg-white px-4 py-2 rounded-full font-bold shadow-md text-yellow-600 hover:bg-yellow-100 z-10"
      >
        ⬅ Geri
      </button>

      <h2 className="text-4xl md:text-5xl font-bold text-yellow-600 mt-12 mb-8 text-center drop-shadow-sm font-fredoka">
        Masal Kitabım
      </h2>

      {/* Step 1: Character Selection */}
      <div className="w-full max-w-6xl mb-8">
         <h3 className="text-2xl font-bold text-yellow-700 mb-4 pl-4">Karakterlerini Seç (Sırayla)</h3>
         {savedCharacters.length === 0 ? (
           <div className="text-center p-8 bg-white rounded-xl shadow-md text-gray-400 font-bold">
             Henüz hiç karakterin yok! Önce 'Karakter Yap' ekranına gitmelisin.
           </div>
         ) : (
           <div className="flex gap-4 overflow-x-auto p-4 pb-8 scrollbar-hide">
             {savedCharacters.map((char) => {
               const isSelected = selectedChars.find(c => c.id === char.id);
               const index = selectedChars.findIndex(c => c.id === char.id);
               return (
                 <button 
                   key={char.id} 
                   onClick={() => toggleChar(char)}
                   className={`flex-shrink-0 relative w-32 md:w-40 bg-white rounded-xl shadow-md p-2 border-4 transition-all hover:scale-105 active:scale-95 ${isSelected ? 'border-yellow-400 ring-2 ring-yellow-200' : 'border-transparent'}`}
                 >
                   {isSelected && (
                     <div className="absolute -top-3 -right-3 bg-yellow-400 text-white w-8 h-8 rounded-full flex items-center justify-center font-bold shadow-sm z-10">
                       {index + 1}
                     </div>
                   )}
                   <img src={char.imageUrl} alt={char.name} className="w-full h-32 md:h-40 object-cover rounded-lg bg-gray-50" />
                   <p className="text-center text-sm font-bold text-gray-500 mt-2 truncate">{char.name}</p>
                 </button>
               );
             })}
           </div>
         )}
      </div>

      {/* Action Button */}
      {selectedChars.length > 0 && (
        <button
          onClick={handleCreateStory}
          disabled={loading}
          className="bg-yellow-400 text-white text-2xl font-bold py-4 px-12 rounded-full shadow-lg hover:bg-yellow-500 transition-all active:scale-95 disabled:opacity-50 mb-8"
        >
          {loading ? 'Hikaye Yazılıyor... ✍️' : 'Hikaye Oluştur! 📖'}
        </button>
      )}

      {/* Story Display & Audio Controls */}
      {story && !loading && (
        <div className="w-full max-w-4xl bg-white rounded-3xl p-8 shadow-xl border-8 border-yellow-200 mb-12 relative">
          
          <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 bg-white px-6 py-2 rounded-full shadow-md flex gap-4">
             {audioState === 'playing' ? (
               <button onClick={pauseAudio} className="text-4xl hover:scale-110 transition-transform">⏸️</button>
             ) : (
               <button onClick={playAudio} className="text-4xl hover:scale-110 transition-transform">▶️</button>
             )}
             <button onClick={stopAudio} className="text-4xl hover:scale-110 transition-transform">⏹️</button>
          </div>

          <div className="mt-8 prose prose-lg md:prose-2xl text-gray-700 font-medium leading-relaxed font-fredoka">
            {story.split('\n').map((line, i) => (
              <p key={i} className="mb-4">{line}</p>
            ))}
          </div>

          <div className="mt-8 flex gap-4 overflow-x-auto pb-4 justify-center">
            {selectedChars.map((char, i) => (
               <img key={i} src={char.imageUrl} className="w-20 h-20 rounded-full border-2 border-yellow-200 object-cover shadow-sm" alt="char" />
            ))}
          </div>
        </div>
      )}

    </div>
  );
};

export default StoryMode;