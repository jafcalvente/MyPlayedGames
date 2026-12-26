import type { FirebaseWebConfig, GameEntry, GameStatus, Platform } from '../types/game';
import { createGameId } from './games';
import { isSafeCoverUrl } from './image';

export interface BackupPayload {
  version: 1;
  exportedAt: string;
  games: GameEntry[];
}

const VALID_PLATFORMS = new Set<Platform>(['playstation', 'switch']);
const VALID_STATUSES = new Set<GameStatus>(['playing', 'completed', 'paused', 'dropped']);

export function exportGamesToJson(games: GameEntry[]): string {
  const payload: BackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    games,
  };
  return JSON.stringify(payload, null, 2);
}

function normalizeGameEntry(raw: unknown): GameEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  const title = typeof obj.title === 'string' ? obj.title.trim() : '';
  if (!title) return null;

  const platform =
    typeof obj.platform === 'string' && VALID_PLATFORMS.has(obj.platform as Platform)
      ? (obj.platform as Platform)
      : 'playstation';

  const status =
    typeof obj.status === 'string' && VALID_STATUSES.has(obj.status as GameStatus)
      ? (obj.status as GameStatus)
      : 'completed';

  const playedYear =
    typeof obj.playedYear === 'number' && Number.isInteger(obj.playedYear) && obj.playedYear >= 1970 && obj.playedYear <= 2100
      ? obj.playedYear
      : null;

  const playedMonth =
    playedYear !== null &&
    typeof obj.playedMonth === 'number' &&
    Number.isInteger(obj.playedMonth) &&
    obj.playedMonth >= 1 &&
    obj.playedMonth <= 12
      ? obj.playedMonth
      : null;

  const rating =
    typeof obj.rating === 'number' && obj.rating >= 1 && obj.rating <= 5
      ? Math.round(obj.rating)
      : null;

  const notes = typeof obj.notes === 'string' ? obj.notes : '';
  const rawCover = typeof obj.coverUrl === 'string' ? obj.coverUrl.trim() : '';
  const coverUrl = isSafeCoverUrl(rawCover) ? rawCover : '';

  const now = Date.now();
  const createdAt = typeof obj.createdAt === 'number' && Number.isFinite(obj.createdAt) ? obj.createdAt : now;
  const updatedAt = typeof obj.updatedAt === 'number' && Number.isFinite(obj.updatedAt) ? obj.updatedAt : createdAt;
  const id = typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : createGameId();

  return {
    id,
    title,
    platform,
    status,
    playedYear,
    playedMonth,
    rating,
    notes,
    coverUrl,
    createdAt,
    updatedAt,
  };
}

export function parseImportedGames(rawText: string): { games: GameEntry[]; skipped: number } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('INVALID_JSON');
  }

  let list: unknown[] | null = null;
  if (Array.isArray(parsed)) {
    list = parsed;
  } else if (parsed && typeof parsed === 'object' && Array.isArray((parsed as Record<string, unknown>).games)) {
    list = (parsed as Record<string, unknown>).games as unknown[];
  }

  if (!list) {
    throw new Error('INVALID_BACKUP_FORMAT');
  }

  const games: GameEntry[] = [];
  let skipped = 0;
  for (const item of list) {
    const normalized = normalizeGameEntry(item);
    if (normalized) games.push(normalized);
    else skipped += 1;
  }

  return { games, skipped };
}

export function mergeGames(
  existing: GameEntry[],
  incoming: GameEntry[],
): { merged: GameEntry[]; addedCount: number; updatedCount: number } {
  const byId = new Map<string, GameEntry>();
  for (const game of existing) {
    byId.set(game.id, game);
  }

  let addedCount = 0;
  let updatedCount = 0;

  for (const item of incoming) {
    const prev = byId.get(item.id);
    if (!prev) {
      byId.set(item.id, item);
      addedCount += 1;
    } else if (item.updatedAt >= prev.updatedAt) {
      byId.set(item.id, item);
      updatedCount += 1;
    }
  }

  return {
    merged: Array.from(byId.values()),
    addedCount,
    updatedCount,
  };
}

function extractConfigField(source: string, fieldName: string): string | undefined {
  const regex = new RegExp(`["']?${fieldName}["']?\\s*:\\s*["']([^"']+)["']`);
  const match = source.match(regex);
  return match?.[1]?.trim() || undefined;
}

export function parseFirebaseConfigInput(rawText: string): FirebaseWebConfig | null {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  // Try strict JSON first
  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    if (parsed && typeof parsed === 'object') {
      const apiKey = typeof parsed.apiKey === 'string' ? parsed.apiKey.trim() : '';
      const authDomain = typeof parsed.authDomain === 'string' ? parsed.authDomain.trim() : '';
      const projectId = typeof parsed.projectId === 'string' ? parsed.projectId.trim() : '';
      const appId = typeof parsed.appId === 'string' ? parsed.appId.trim() : '';
      if (apiKey && authDomain && projectId && appId) {
        const result: FirebaseWebConfig = { apiKey, authDomain, projectId, appId };
        if (typeof parsed.storageBucket === 'string' && parsed.storageBucket.trim()) {
          result.storageBucket = parsed.storageBucket.trim();
        }
        if (typeof parsed.messagingSenderId === 'string' && parsed.messagingSenderId.trim()) {
          result.messagingSenderId = parsed.messagingSenderId.trim();
        }
        return result;
      }
    }
  } catch {
    // Fall through to safe regex extraction for JS snippets copied from Firebase Console
  }

  const apiKey = extractConfigField(trimmed, 'apiKey');
  const authDomain = extractConfigField(trimmed, 'authDomain');
  const projectId = extractConfigField(trimmed, 'projectId');
  const appId = extractConfigField(trimmed, 'appId');

  if (!apiKey || !authDomain || !projectId || !appId) {
    return null;
  }

  const result: FirebaseWebConfig = { apiKey, authDomain, projectId, appId };
  const storageBucket = extractConfigField(trimmed, 'storageBucket');
  const messagingSenderId = extractConfigField(trimmed, 'messagingSenderId');
  if (storageBucket) result.storageBucket = storageBucket;
  if (messagingSenderId) result.messagingSenderId = messagingSenderId;
  return result;
}
