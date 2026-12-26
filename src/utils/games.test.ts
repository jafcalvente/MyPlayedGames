import { describe, expect, it } from 'vitest';
import type { GameEntry } from '../types/game';
import {
  computeStats,
  filterAndSortGames,
  formatPlayedDate,
  getGameInitials,
} from './games';

const sampleGames: GameEntry[] = [
  {
    id: '1',
    title: 'Astro Bot',
    platform: 'playstation',
    status: 'completed',
    playedYear: 2025,
    playedMonth: 9,
    rating: 5,
    notes: 'Increíble plataformero con DualSense',
    coverUrl: '',
    createdAt: 100,
    updatedAt: 200,
  },
  {
    id: '2',
    title: 'The Legend of Zelda: Echoes of Wisdom',
    platform: 'switch',
    status: 'playing',
    playedYear: 2026,
    playedMonth: 2,
    rating: 4,
    notes: 'Muy creativo',
    coverUrl: '',
    createdAt: 150,
    updatedAt: 250,
  },
  {
    id: '3',
    title: 'God of War Ragnarök',
    platform: 'playstation',
    status: 'paused',
    playedYear: 2024,
    playedMonth: null,
    rating: null,
    notes: 'Pendiente del final',
    coverUrl: '',
    createdAt: 50,
    updatedAt: 300,
  },
];

describe('games utils', () => {
  it('computes stats accurately', () => {
    expect(computeStats(sampleGames)).toEqual({
      total: 3,
      playstation: 2,
      switchCount: 1,
      completed: 1,
      playing: 1,
    });
  });

  it('filters by platform, status, and accent-insensitive query', () => {
    const byPlatform = filterAndSortGames(sampleGames, {
      query: '',
      platform: 'switch',
      status: 'all',
      sort: 'playedDateDesc',
    });
    expect(byPlatform.map((g) => g.id)).toEqual(['2']);

    const byAccentQuery = filterAndSortGames(sampleGames, {
      query: 'ragnarok',
      platform: 'all',
      status: 'all',
      sort: 'playedDateDesc',
    });
    expect(byAccentQuery.map((g) => g.id)).toEqual(['3']);

    const byNotesQuery = filterAndSortGames(sampleGames, {
      query: 'increible',
      platform: 'all',
      status: 'all',
      sort: 'playedDateDesc',
    });
    expect(byNotesQuery.map((g) => g.id)).toEqual(['1']);
  });

  it('sorts by playedDateDesc, updatedAtDesc, ratingDesc, and titleAsc', () => {
    expect(
      filterAndSortGames(sampleGames, {
        query: '',
        platform: 'all',
        status: 'all',
        sort: 'playedDateDesc',
      }).map((g) => g.id),
    ).toEqual(['2', '1', '3']);

    expect(
      filterAndSortGames(sampleGames, {
        query: '',
        platform: 'all',
        status: 'all',
        sort: 'updatedAtDesc',
      }).map((g) => g.id),
    ).toEqual(['3', '2', '1']);

    expect(
      filterAndSortGames(sampleGames, {
        query: '',
        platform: 'all',
        status: 'all',
        sort: 'ratingDesc',
      }).map((g) => g.id),
    ).toEqual(['1', '2', '3']);

    expect(
      filterAndSortGames(sampleGames, {
        query: '',
        platform: 'all',
        status: 'all',
        sort: 'titleAsc',
      }).map((g) => g.id),
    ).toEqual(['1', '3', '2']);
  });

  it('formats played dates and initials', () => {
    expect(formatPlayedDate(null, null, 'es')).toBe('');
    expect(formatPlayedDate(2025, null, 'es')).toBe('2025');
    expect(formatPlayedDate(2026, 3, 'en')).toContain('2026');
    expect(getGameInitials('Astro Bot')).toBe('AB');
    expect(getGameInitials('Hades')).toBe('HA');
    expect(getGameInitials('   ')).toBe('PG');
  });
});
