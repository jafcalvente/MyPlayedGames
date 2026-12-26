import { describe, expect, it } from 'vitest';
import type { GameEntry } from '../types/game';
import {
  exportGamesToJson,
  mergeGames,
  parseFirebaseConfigInput,
  parseImportedGames,
} from './backup';

const baseGame: GameEntry = {
  id: 'g1',
  title: 'Returnal',
  platform: 'playstation',
  status: 'completed',
  playedYear: 2025,
  playedMonth: 11,
  rating: 5,
  notes: 'Brutal',
  coverUrl: 'https://example.com/returnal.jpg',
  createdAt: 1000,
  updatedAt: 2000,
};

describe('backup utils', () => {
  it('round-trips JSON export and import', () => {
    const json = exportGamesToJson([baseGame]);
    const result = parseImportedGames(json);
    expect(result.skipped).toBe(0);
    expect(result.games).toEqual([baseGame]);
  });

  it('skips invalid entries and strips unsafe cover URLs', () => {
    const raw = JSON.stringify([
      { title: '   ', platform: 'switch' },
      {
        id: 'g2',
        title: 'Metroid Dread',
        platform: 'switch',
        status: 'completed',
        coverUrl: 'javascript:alert(1)',
      },
    ]);
    const result = parseImportedGames(raw);
    expect(result.skipped).toBe(1);
    expect(result.games).toHaveLength(1);
    expect(result.games[0].coverUrl).toBe('');
  });

  it('throws on malformed JSON', () => {
    expect(() => parseImportedGames('{bad json')).toThrow('INVALID_JSON');
  });

  it('merges games keeping newer updatedAt', () => {
    const older: GameEntry = { ...baseGame, notes: 'Old', updatedAt: 1500 };
    const newer: GameEntry = { ...baseGame, notes: 'New', updatedAt: 3000 };
    const extra: GameEntry = { ...baseGame, id: 'g2', title: 'Pikmin 4', platform: 'switch' };

    const res1 = mergeGames([baseGame], [older, extra]);
    expect(res1.addedCount).toBe(1);
    expect(res1.updatedCount).toBe(0);
    expect(res1.merged.find((g) => g.id === 'g1')?.notes).toBe('Brutal');

    const res2 = mergeGames([baseGame], [newer]);
    expect(res2.addedCount).toBe(0);
    expect(res2.updatedCount).toBe(1);
    expect(res2.merged.find((g) => g.id === 'g1')?.notes).toBe('New');
  });

  it('parses both strict JSON and Firebase Console JS snippets', () => {
    const jsonCfg = parseFirebaseConfigInput(
      JSON.stringify({
        apiKey: 'AIza123',
        authDomain: 'my-app.firebaseapp.com',
        projectId: 'my-app',
        appId: '1:123:web:abc',
      }),
    );
    expect(jsonCfg?.projectId).toBe('my-app');

    const snippet = `
      const firebaseConfig = {
        apiKey: "AIzaXYZ",
        authDomain: "demo.firebaseapp.com",
        projectId: "demo-123",
        storageBucket: "demo.firebasestorage.app",
        messagingSenderId: "999",
        appId: "1:999:web:def"
      };
    `;
    const parsedSnippet = parseFirebaseConfigInput(snippet);
    expect(parsedSnippet).toEqual({
      apiKey: 'AIzaXYZ',
      authDomain: 'demo.firebaseapp.com',
      projectId: 'demo-123',
      storageBucket: 'demo.firebasestorage.app',
      messagingSenderId: '999',
      appId: '1:999:web:def',
    });

    expect(parseFirebaseConfigInput('{"apiKey": "only-one"}')).toBeNull();
  });
});
