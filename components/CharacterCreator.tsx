import React, { useState } from 'react';
import { generateImage, speakText } from '../services/geminiService';
import { Character } from '../types';

interface CharacterCreatorProps {
  onBack: () => void;
  savedCharacters: Character[];
  onAddCharacter: (char: Character) => void;
}

const CharacterCreator: React.FC<CharacterCreatorProps> = ({ onBack, savedCharacters, onAddCharacter }) => {
  const [loading, setLoading] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  
  // Selection state (Keys are English for API, Values are Turkish for UI)
  const [species, setSpecies] = useState({ id: 'Cat', label: 'Kedi' });
  const [color, setColor] = useState({ id: 'Blue', label: 'Mavi' });
  const [accessory, setAccessory] = useState({ id: 'Hat', label: 'Şapka' });
  const [customDescription, setCustomDescription] = useState('');

  const speciesOptions = [
    { id: 'Cat', label: 'Kedi' },
    { id: 'Dog', label: 'Köpek' },
    { id: 'Robot', label: 'Robot' },
    { id: 'Monster', label: 'Canavar' },
    { id: 'Bunny', label: 'Tavşan' }
  ];

  const colorOptions = [
    { id: 'Blue', label: 'Mavi' },
    { id: 'Pink', label: 'Pembe' },
    { id: 'Green', label: 'Yeşil' },
    { id: 'Orange', label: 'Turuncu' },
    { id: 'Purple', label: 'Mor' }
  ];

  const accessoryOptions = [
    { id: 'Hat', label: 'Şapka' },
    { id: 'Glasses', label: 'Gözlük' },
    { id: 'Cape', label: 'Pelerin' },
    { id: 'Scarf', label: 'Atkı' },
    { id: 'Crown', label: 'Taç' }
  ];

  const handleCreate = async () => {
    setLoading(true);
    setImageUrl(null);
    const prompt = `A cute ${color.id} ${species.id} wearing a ${accessory.id}, ${customDescription}, joyful expression, full body character design, 3d render style white background`;
    
    const url = await generateImage(prompt);
    
    if (url) {
       setImageUrl(url);
       const newChar: Character = {
         id: Date.now().toString(),
         imageUrl: url,
         name: `${color.label} ${species.label}`
       };
       onAddCharacter(newChar);
       await speakText(`Harika! İşte karşında ${accessory.label} takan ${color.label} bir ${species.label}! ${customDescription ? 'Ve tam istediğin gibi.' : ''}`);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-blue-50 p-4 flex flex-col items-center relative">
       <button 
        onClick={onBack}
        className="absolute top-4 left-4 bg-white px-4 py-2 rounded-full font-bold shadow-md text-blue-500 hover:bg-blue-100 z-10"
      >
        ⬅ Geri
      </button>

      <h2 className="text-3xl md:text-5xl font-bold text-blue-500 mt-12 mb-8 text-center drop-shadow-sm">
        Kahramanını Yarat
      </h2>

      <div className="flex flex-col md:flex-row gap-8 w-full max-w-6xl mb-12">
        
        {/* Controls */}
        <div className="flex-1 bg-white rounded-3xl p-6 shadow-lg border-4 border-blue-100">
           <div className="space-y-6">
             {/* Species */}
             <div>
                <label className="block text-xl font-bold text-gray-500 mb-2">Bu kim?</label>
                <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                   {speciesOptions.map(opt => (
                     <button 
                        key={opt.id}
                        onClick={() => setSpecies(opt)}
                        className={`px-4 py-2 rounded-xl border-2 font-bold whitespace-nowrap transition-colors ${species.id === opt.id ? 'bg-blue-400 text-white border-blue-400' : 'border-gray-200 text-gray-400'}`}
                     >
                       {opt.label}
                     </button>
                   ))}
                </div>
             </div>

             {/* Color */}
             <div>
                <label className="block text-xl font-bold text-gray-500 mb-2">Hangi renk?</label>
                <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                   {colorOptions.map(opt => (
                     <button 
                        key={opt.id}
                        onClick={() => setColor(opt)}
                        className={`px-4 py-2 rounded-xl border-2 font-bold whitespace-nowrap transition-colors ${color.id === opt.id ? 'bg-blue-400 text-white border-blue-400' : 'border-gray-200 text-gray-400'}`}
                     >
                       {opt.label}
                     </button>
                   ))}
                </div>
             </div>

              {/* Accessory */}
              <div>
                <label className="block text-xl font-bold text-gray-500 mb-2">Aksesuar?</label>
                <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                   {accessoryOptions.map(opt => (
                     <button 
                        key={opt.id}
                        onClick={() => setAccessory(opt)}
                        className={`px-4 py-2 rounded-xl border-2 font-bold whitespace-nowrap transition-colors ${accessory.id === opt.id ? 'bg-blue-400 text-white border-blue-400' : 'border-gray-200 text-gray-400'}`}
                     >
                       {opt.label}
                     </button>
                   ))}
                </div>
             </div>

             {/* Custom Text */}
             <div>
                <label className="block text-xl font-bold text-gray-500 mb-2">Başka ne olsun?</label>
                <input 
                  type="text"
                  value={customDescription}
                  onChange={(e) => setCustomDescription(e.target.value)}
                  placeholder="Örn: Kanatları olsun, elinde dondurma olsun..."
                  className="w-full p-3 rounded-xl border-2 border-gray-200 focus:border-blue-400 outline-none text-lg"
                />
             </div>

             <button 
                onClick={handleCreate}
                disabled={loading}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-blue-400 to-cyan-400 text-white text-2xl font-bold shadow-lg hover:shadow-xl active:scale-95 transition-all disabled:opacity-50"
             >
               {loading ? 'Sihir Yapılıyor... ✨' : 'Oluştur! 🚀'}
             </button>
           </div>
        </div>

        {/* Preview */}
        <div className="flex-1 bg-white rounded-3xl p-6 shadow-lg border-4 border-blue-100 flex items-center justify-center min-h-[400px]">
           {loading ? (
             <div className="animate-pulse text-blue-300 font-bold text-2xl text-center">
               Arkadaşın çiziliyor... <br/>
               <span className="text-6xl mt-4 block">🎨</span>
             </div>
           ) : imageUrl ? (
             <div className="relative w-full h-full flex flex-col items-center">
                <img src={imageUrl} alt="Generated Character" className="rounded-xl shadow-md w-full h-auto object-contain max-h-[500px]" />
                <p className="mt-4 text-center text-gray-400 text-sm">Gemini 2.5 ile oluşturuldu</p>
             </div>
           ) : (
             <div className="text-gray-300 font-bold text-2xl text-center">
               Karakterin burada görünecek! <br/>
               <span className="text-6xl mt-4 block">🖼️</span>
             </div>
           )}
        </div>
      </div>

      {/* Saved Characters List */}
      {savedCharacters.length > 0 && (
        <div className="w-full max-w-6xl mb-12">
           <h3 className="text-2xl font-bold text-blue-500 mb-4 pl-4">Karakterlerin</h3>
           <div className="flex gap-4 overflow-x-auto p-4 pb-8">
             {savedCharacters.map((char) => (
               <div key={char.id} className="flex-shrink-0 w-32 md:w-40 bg-white rounded-xl shadow-md p-2 border-2 border-blue-100">
                 <img src={char.imageUrl} alt={char.name} className="w-full h-32 md:h-40 object-cover rounded-lg bg-gray-50" />
                 <p className="text-center text-sm font-bold text-gray-500 mt-2 truncate">{char.name}</p>
               </div>
             ))}
           </div>
        </div>
      )}

    </div>
  );
};

export default CharacterCreator;