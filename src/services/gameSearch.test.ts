import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cleanGameTitle,
  cleanWikimediaUrl,
  clearGameSearchCache,
  parseWikipediaGameResults,
  searchGamesWikipedia,
} from './gameSearch';

describe('gameSearch service', () => {
  beforeEach(() => {
    clearGameSearchCache();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('cleans Wikipedia video game disambiguation suffixes', () => {
    expect(cleanGameTitle('God of War (2018 video game)')).toBe('God of War');
    expect(cleanGameTitle('The Last of Us (video game)')).toBe('The Last of Us');
    expect(cleanGameTitle('The Legend of Zelda: Ocarina of Time (2026 video game remake)')).toBe(
      'The Legend of Zelda: Ocarina of Time',
    );
    expect(cleanGameTitle('Astro Bot')).toBe('Astro Bot');
  });

  it('strips utm query parameters and rejects unsafe Wikimedia URLs', () => {
    expect(
      cleanWikimediaUrl(
        'https://upload.wikimedia.org/wikipedia/en/a/a9/Astro_Bot_cover_art.jpg?utm_source=en.wikipedia.org&utm_campaign=api',
      ),
    ).toBe('https://upload.wikimedia.org/wikipedia/en/a/a9/Astro_Bot_cover_art.jpg');
    expect(cleanWikimediaUrl('javascript:alert(1)')).toBe('');
    expect(cleanWikimediaUrl('not-a-url')).toBe('');
  });

  it('filters non-game noise, extracts releaseYear, and ranks video games with covers first', () => {
    const payload = {
      query: {
        pages: {
          '1': {
            pageid: 1,
            index: 1,
            title: 'Astro Bot (series)',
            description: 'Video game series',
            thumbnail: { source: 'https://upload.wikimedia.org/series.jpg' },
          },
          '2': {
            pageid: 2,
            index: 2,
            title: 'The Game Awards 2024',
            description: 'Video game awards show',
            thumbnail: { source: 'https://upload.wikimedia.org/tga.jpg' },
          },
          '3': {
            pageid: 3,
            index: 3,
            title: 'Characters of Astro Bot',
            description: 'Characters in Astro Bot video game',
          },
          '4': {
            pageid: 4,
            index: 4,
            title: 'Astro Bot',
            description: '2024 video game',
            thumbnail: {
              source:
                'https://upload.wikimedia.org/wikipedia/en/a/a9/Astro_Bot_cover_art.jpg?utm_source=wiki',
            },
          },
          '5': {
            pageid: 5,
            index: 5,
            title: 'Astro Bot Rescue Mission (video game)',
            description: '2018 video game',
          },
          '6': {
            pageid: 6,
            index: 6,
            title: 'List of PlayStation 5 games',
            description: 'Wikimedia list article',
          },
        },
      },
    };

    const results = parseWikipediaGameResults(payload);
    expect(results).toHaveLength(2);
    expect(results[0]).toEqual({
      id: 4,
      title: 'Astro Bot',
      rawTitle: 'Astro Bot',
      description: '2024 video game',
      releaseYear: 2024,
      coverUrl: 'https://upload.wikimedia.org/wikipedia/en/a/a9/Astro_Bot_cover_art.jpg',
    });
    expect(results[1]).toEqual({
      id: 5,
      title: 'Astro Bot Rescue Mission',
      rawTitle: 'Astro Bot Rescue Mission (video game)',
      description: '2018 video game',
      releaseYear: 2018,
      coverUrl: '',
    });
  });

  it('fetches Wikipedia with CORS origin=* and caches repeated queries', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        query: {
          pages: {
            '77': {
              pageid: 77,
              index: 1,
              title: 'Astro Bot',
              description: '2024 video game',
              thumbnail: { source: 'https://upload.wikimedia.org/astro.jpg' },
            },
          },
        },
      }),
    } as Response);

    const shortResults = await searchGamesWikipedia('a');
    expect(shortResults).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();

    const first = await searchGamesWikipedia('Astro Bot');
    expect(first).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const calledUrl = String(fetchMock.mock.calls[0][0]);
    expect(calledUrl).toContain('origin=*');
    expect(calledUrl).toContain('pilicense=any');
    expect(calledUrl).toContain('Astro+Bot+video+game');

    // Second call with different casing hits the cache
    const second = await searchGamesWikipedia('  astro bot  ');
    expect(second).toEqual(first);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
