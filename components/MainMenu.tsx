import React from 'react';
import { AppScreen } from '../types';

interface MainMenuProps {
  onNavigate: (screen: AppScreen) => void;
}

const MainMenu: React.FC<MainMenuProps> = ({ onNavigate }) => {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-6 bg-gradient-to-b from-blue-100 via-pink-100 to-yellow-100">
      <h1 className="text-5xl md:text-7xl font-bold text-pink-500 mb-12 drop-shadow-lg text-center font-fredoka">
        ✨ Sihirli Eğlence! ✨
      </h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 w-full max-w-6xl">
        
        {/* Decrypt Game */}
        <button
          onClick={() => onNavigate(AppScreen.DECRYPT_GAME)}
          className="wiggle bg-white rounded-3xl p-6 shadow-xl border-b-8 border-purple-200 active:border-b-0 active:translate-y-2 transition-all flex flex-col items-center gap-4 hover:bg-purple-50"
        >
          <div className="text-6xl">🔐</div>
          <span className="text-2xl font-bold text-purple-500">Şifre Çöz</span>
        </button>

        {/* Character Creator */}
        <button
          onClick={() => onNavigate(AppScreen.CHARACTER_CREATOR)}
          className="wiggle bg-white rounded-3xl p-6 shadow-xl border-b-8 border-blue-200 active:border-b-0 active:translate-y-2 transition-all flex flex-col items-center gap-4 hover:bg-blue-50"
        >
          <div className="text-6xl">👾</div>
          <span className="text-2xl font-bold text-blue-500">Karakter Yap</span>
        </button>

        {/* Story Mode */}
        <button
          onClick={() => onNavigate(AppScreen.STORY_MODE)}
          className="wiggle bg-white rounded-3xl p-6 shadow-xl border-b-8 border-yellow-200 active:border-b-0 active:translate-y-2 transition-all flex flex-col items-center gap-4 hover:bg-yellow-50"
        >
          <div className="text-6xl">📖</div>
          <span className="text-2xl font-bold text-yellow-500">Hikaye</span>
        </button>

        {/* Coloring */}
        <button
          onClick={() => onNavigate(AppScreen.COLORING_ACTIVITY)}
          className="wiggle bg-white rounded-3xl p-6 shadow-xl border-b-8 border-green-200 active:border-b-0 active:translate-y-2 transition-all flex flex-col items-center gap-4 hover:bg-green-50"
        >
          <div className="text-6xl">🎨</div>
          <span className="text-2xl font-bold text-green-500">Boyama</span>
        </button>

      </div>
    </div>
  );
};

export default MainMenu;