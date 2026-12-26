import type { GameEntry } from '../types/game';

export const LOCAL_GAMES_KEY = 'mpg-local-games';

export function loadLocalGames(): GameEntry[] {
  try {
    const raw = localStorage.getItem(LOCAL_GAMES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as GameEntry[]) : [];
  } catch {
    return [];
  }
}

export function saveLocalGames(games: GameEntry[]): void {
  try {
    localStorage.setItem(LOCAL_GAMES_KEY, JSON.stringify(games));
  } catch {
    // Ignore quota / privacy errors gracefully
  }
}

export function clearLocalGames(): void {
  try {
    localStorage.removeItem(LOCAL_GAMES_KEY);
  } catch {
    // Ignore storage errors
  }
}
