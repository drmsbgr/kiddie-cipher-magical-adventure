export enum AppScreen {
  MENU = 'MENU',
  DECRYPT_GAME = 'DECRYPT_GAME',
  CHARACTER_CREATOR = 'CHARACTER_CREATOR',
  COLORING_ACTIVITY = 'COLORING_ACTIVITY',
  STORY_MODE = 'STORY_MODE',
}

export interface Character {
  id: string;
  imageUrl: string;
  name: string; // Description or name
}

export interface PuzzleData {
  clues: Array<{
    sequence: string[]; // Array of icons e.g. ["🍎", "🍌"]
    answer: string;     // String value e.g. "35"
  }>;
  target: {
    sequence: string[]; // Array of icons
    answer: string;     // String value
  };
}

export enum GameState {
  IDLE = 'IDLE',
  LOADING = 'LOADING',
  PLAYING = 'PLAYING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR',
}