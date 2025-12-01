import React, { useState } from 'react';
import { AppScreen, Character } from './types';
import MainMenu from './components/MainMenu';
import DecryptionGame from './components/DecryptionGame';
import CharacterCreator from './components/CharacterCreator';
import ColoringActivity from './components/ColoringActivity';
import StoryMode from './components/StoryMode';

const App: React.FC = () => {
  const [currentScreen, setCurrentScreen] = useState<AppScreen>(AppScreen.MENU);
  const [savedCharacters, setSavedCharacters] = useState<Character[]>([]);

  const handleAddCharacter = (char: Character) => {
    setSavedCharacters((prev) => [char, ...prev]);
  };

  const renderScreen = () => {
    switch (currentScreen) {
      case AppScreen.DECRYPT_GAME:
        return (
          <DecryptionGame 
            onBack={() => setCurrentScreen(AppScreen.MENU)} 
            savedCharacters={savedCharacters}
          />
        );
      case AppScreen.CHARACTER_CREATOR:
        return (
          <CharacterCreator 
            onBack={() => setCurrentScreen(AppScreen.MENU)} 
            savedCharacters={savedCharacters}
            onAddCharacter={handleAddCharacter}
          />
        );
      case AppScreen.COLORING_ACTIVITY:
        return (
          <ColoringActivity 
            onBack={() => setCurrentScreen(AppScreen.MENU)} 
            savedCharacters={savedCharacters}
          />
        );
      case AppScreen.STORY_MODE:
        return (
          <StoryMode 
            onBack={() => setCurrentScreen(AppScreen.MENU)} 
            savedCharacters={savedCharacters}
          />
        );
      case AppScreen.MENU:
      default:
        return <MainMenu onNavigate={setCurrentScreen} />;
    }
  };

  return (
    <div className="antialiased text-gray-800">
       {renderScreen()}
    </div>
  );
};

export default App;