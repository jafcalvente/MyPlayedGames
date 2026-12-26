export type Platform = 'playstation' | 'switch';

export type GameStatus = 'playing' | 'completed' | 'paused' | 'dropped';

export type SortOption = 'playedDateDesc' | 'updatedAtDesc' | 'ratingDesc' | 'titleAsc';

export type ViewMode = 'cards' | 'covers';

export type Language = 'es' | 'en';

export type ThemePreference = 'system' | 'light' | 'dark';

export interface GameEntry {
  id: string;
  title: string;
  platform: Platform;
  status: GameStatus;
  playedYear: number | null;
  playedMonth: number | null;
  rating: number | null;
  notes: string;
  coverUrl: string;
  createdAt: number;
  updatedAt: number;
}

export interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
  storageBucket?: string;
  messagingSenderId?: string;
}

export interface FilterState {
  query: string;
  platform: 'all' | Platform;
  status: 'all' | GameStatus;
  sort: SortOption;
}

export interface GameStats {
  total: number;
  playstation: number;
  switchCount: number;
  completed: number;
  playing: number;
}

export type SyncMode = 'local' | 'cloud';

export type CloudStatus =
  | 'unconfigured'
  | 'initializing'
  | 'signed-out'
  | 'syncing'
  | 'synced'
  | 'access-denied'
  | 'error';
