import type { FilterState, GameEntry, GameStats, Language } from '../types/game';

export function createGameId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `game-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function normalizeForSearch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

function playedSortKey(game: GameEntry): number {
  const year = game.playedYear ?? 0;
  const month = year > 0 ? (game.playedMonth ?? 0) : 0;
  return year * 100 + month;
}

export function filterAndSortGames(games: GameEntry[], filter: FilterState): GameEntry[] {
  const normalizedQuery = normalizeForSearch(filter.query);

  const filtered = games.filter((game) => {
    if (filter.platform !== 'all' && game.platform !== filter.platform) {
      return false;
    }
    if (filter.status !== 'all' && game.status !== filter.status) {
      return false;
    }
    if (normalizedQuery) {
      const haystack = normalizeForSearch(`${game.title} ${game.notes}`);
      if (!haystack.includes(normalizedQuery)) {
        return false;
      }
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (filter.sort) {
      case 'playedDateDesc': {
        const diff = playedSortKey(b) - playedSortKey(a);
        return diff !== 0 ? diff : b.updatedAt - a.updatedAt;
      }
      case 'updatedAtDesc':
        return b.updatedAt - a.updatedAt;
      case 'ratingDesc': {
        const diff = (b.rating ?? -1) - (a.rating ?? -1);
        return diff !== 0 ? diff : b.updatedAt - a.updatedAt;
      }
      case 'titleAsc':
        return a.title.localeCompare(b.title, undefined, { sensitivity: 'base' });
      default:
        return 0;
    }
  });
}

export function computeStats(games: GameEntry[]): GameStats {
  let playstation = 0;
  let switchCount = 0;
  let completed = 0;
  let playing = 0;

  for (const game of games) {
    if (game.platform === 'playstation') playstation += 1;
    else if (game.platform === 'switch') switchCount += 1;

    if (game.status === 'completed') completed += 1;
    else if (game.status === 'playing') playing += 1;
  }

  return {
    total: games.length,
    playstation,
    switchCount,
    completed,
    playing,
  };
}

export function formatPlayedDate(
  year: number | null,
  month: number | null,
  lang: Language,
): string {
  if (!year) return '';
  if (!month || month < 1 || month > 12) return String(year);

  const locale = lang === 'es' ? 'es-ES' : 'en-US';
  const formatter = new Intl.DateTimeFormat(locale, {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
  const formatted = formatter.format(new Date(Date.UTC(year, month - 1, 15)));
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function getGameInitials(title: string): string {
  const words = title
    .trim()
    .split(/\s+/)
    .filter((w) => /[a-zA-Z0-9\u00C0-\u024F]/.test(w));
  if (words.length === 0) return 'PG';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}
