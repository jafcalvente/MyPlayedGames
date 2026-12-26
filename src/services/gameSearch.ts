export interface GameSuggestion {
  id: number;
  title: string;
  rawTitle: string;
  description: string;
  releaseYear: number | null;
  coverUrl: string;
}

interface WikipediaPage {
  pageid?: number;
  title?: string;
  index?: number;
  description?: string;
  thumbnail?: {
    source?: string;
  };
}

interface WikipediaSearchResponse {
  query?: {
    pages?: Record<string, WikipediaPage>;
  };
}

const MAX_CACHE_ENTRIES = 50;
const MAX_SUGGESTIONS = 6;
const searchCache = new Map<string, GameSuggestion[]>();

const EXCLUDED_TITLE_PREFIXES = ['list of ', 'characters of ', 'music of '];
const EXCLUDED_DESCRIPTION_PATTERN =
  /\b(disambiguation|awards show|video game series|video game franchise|media franchise|video game character|fictional character|community|film|television|tv series|soundtrack|album|company|developer|publisher)\b/i;
const VIDEO_GAME_PATTERN = /\bvideo game\b|\bgame\b/i;
const DISAMBIGUATION_SUFFIX_PATTERN =
  /\s*\((?:\d{4}\s+)?(?:video\s+game(?:\s+remake|\s+remaster)?|game)\)\s*$/i;
const YEAR_PATTERN = /\b(19[7-9]\d|20\d{2})\b/;

export function cleanGameTitle(rawTitle: string): string {
  return rawTitle.replace(DISAMBIGUATION_SUFFIX_PATTERN, '').trim();
}

export function cleanWikimediaUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return '';
    }
    for (const key of Array.from(parsed.searchParams.keys())) {
      if (key.toLowerCase().startsWith('utm_')) {
        parsed.searchParams.delete(key);
      }
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

export function parseWikipediaGameResults(payload: unknown): GameSuggestion[] {
  if (!payload || typeof payload !== 'object') return [];
  const pagesObj = (payload as WikipediaSearchResponse).query?.pages;
  if (!pagesObj || typeof pagesObj !== 'object') return [];

  const ranked: Array<{ suggestion: GameSuggestion; tier: number; index: number }> = [];

  for (const page of Object.values(pagesObj)) {
    const rawTitle = typeof page.title === 'string' ? page.title.trim() : '';
    const id = typeof page.pageid === 'number' ? page.pageid : 0;
    if (!rawTitle || !id) continue;

    const lowerTitle = rawTitle.toLowerCase();
    if (EXCLUDED_TITLE_PREFIXES.some((prefix) => lowerTitle.startsWith(prefix))) {
      continue;
    }

    const description = typeof page.description === 'string' ? page.description.trim() : '';
    const isExplicitVideoGame =
      /\bvideo game\b/i.test(description) || /\bvideo game\b/i.test(rawTitle);

    if (description && EXCLUDED_DESCRIPTION_PATTERN.test(description) && !isExplicitVideoGame) {
      continue;
    }
    // Also exclude explicit series/character/community entries even if they mention "video game"
    if (
      description &&
      /\b(video game series|video game franchise|video game character|fictional character|awards show|pre-release community|characters in)\b/i.test(
        description,
      )
    ) {
      continue;
    }

    const coverUrl =
      typeof page.thumbnail?.source === 'string' ? cleanWikimediaUrl(page.thumbnail.source) : '';

    const yearMatch = description.match(YEAR_PATTERN) ?? rawTitle.match(YEAR_PATTERN);
    const releaseYear = yearMatch ? Number.parseInt(yearMatch[1], 10) : null;

    const title = cleanGameTitle(rawTitle);
    const isGame = isExplicitVideoGame || VIDEO_GAME_PATTERN.test(description);

    // Lower tier number = higher priority
    let tier = 3;
    if (isGame && coverUrl) tier = 0;
    else if (isGame) tier = 1;
    else if (coverUrl) tier = 2;

    ranked.push({
      suggestion: {
        id,
        title: title || rawTitle,
        rawTitle,
        description,
        releaseYear,
        coverUrl,
      },
      tier,
      index: typeof page.index === 'number' ? page.index : 999,
    });
  }

  ranked.sort((a, b) => (a.tier !== b.tier ? a.tier - b.tier : a.index - b.index));

  return ranked.slice(0, MAX_SUGGESTIONS).map((entry) => entry.suggestion);
}

export function clearGameSearchCache(): void {
  searchCache.clear();
}

export async function searchGamesWikipedia(
  query: string,
  signal?: AbortSignal,
): Promise<GameSuggestion[]> {
  const normalized = query.trim().replace(/\s+/g, ' ');
  if (normalized.length < 2) return [];

  const cacheKey = normalized.toLowerCase();
  const cached = searchCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const gsrsearch = /\bgame\b/i.test(normalized) ? normalized : `${normalized} video game`;
  const url = new URL('https://en.wikipedia.org/w/api.php');
  url.searchParams.set('action', 'query');
  url.searchParams.set('format', 'json');
  url.searchParams.set('origin', '*');
  url.searchParams.set('generator', 'search');
  url.searchParams.set('gsrsearch', gsrsearch);
  url.searchParams.set('gsrlimit', '8');
  url.searchParams.set('prop', 'pageimages|description');
  url.searchParams.set('pilicense', 'any');
  url.searchParams.set('pithumbsize', '400');

  const response = await fetch(url.toString(), { signal });
  if (!response.ok) {
    throw new Error(`Wikipedia search failed (${response.status})`);
  }

  const payload = (await response.json()) as unknown;
  const results = parseWikipediaGameResults(payload);

  if (searchCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = searchCache.keys().next().value;
    if (oldestKey !== undefined) searchCache.delete(oldestKey);
  }
  searchCache.set(cacheKey, results);

  return results;
}
