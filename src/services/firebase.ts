import { deleteApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  setPersistence,
  signInWithPopup,
  signInWithRedirect,
  signOut as firebaseSignOut,
  type Auth,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getFirestore,
  initializeFirestore,
  onSnapshot,
  persistentLocalCache,
  persistentMultipleTabManager,
  setDoc,
  writeBatch,
  type Firestore,
  type Unsubscribe,
} from 'firebase/firestore';
import type { FirebaseWebConfig, GameEntry } from '../types/game';
import { parseFirebaseConfigInput } from '../utils/backup';

export const FIREBASE_CONFIG_STORAGE_KEY = 'mpg-firebase-config';
const CUSTOM_APP_NAME = 'my-played-games-app';

export interface FirebaseClient {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
  config: FirebaseWebConfig;
}

export interface ActiveFirebaseConfigState {
  config: FirebaseWebConfig | null;
  source: 'env' | 'local' | 'none';
  hasEnvConfig: boolean;
}

export function getEnvFirebaseConfig(): FirebaseWebConfig | null {
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY?.trim();
  const authDomain = import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim();
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim();
  const appId = import.meta.env.VITE_FIREBASE_APP_ID?.trim();

  if (!apiKey || !authDomain || !projectId || !appId) {
    return null;
  }

  const config: FirebaseWebConfig = { apiKey, authDomain, projectId, appId };
  const storageBucket = import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim();
  const messagingSenderId = import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim();
  if (storageBucket) config.storageBucket = storageBucket;
  if (messagingSenderId) config.messagingSenderId = messagingSenderId;
  return config;
}

export function loadStoredFirebaseConfig(): FirebaseWebConfig | null {
  try {
    const raw = localStorage.getItem(FIREBASE_CONFIG_STORAGE_KEY);
    if (!raw) return null;
    return parseFirebaseConfigInput(raw);
  } catch {
    return null;
  }
}

export function saveStoredFirebaseConfig(config: FirebaseWebConfig): void {
  try {
    localStorage.setItem(FIREBASE_CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore storage errors
  }
}

export function clearStoredFirebaseConfig(): void {
  try {
    localStorage.removeItem(FIREBASE_CONFIG_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function getActiveFirebaseConfig(): ActiveFirebaseConfigState {
  const envConfig = getEnvFirebaseConfig();
  const storedConfig = loadStoredFirebaseConfig();

  if (storedConfig) {
    return {
      config: storedConfig,
      source: 'local',
      hasEnvConfig: envConfig !== null,
    };
  }
  if (envConfig) {
    return {
      config: envConfig,
      source: 'env',
      hasEnvConfig: true,
    };
  }
  return {
    config: null,
    source: 'none',
    hasEnvConfig: false,
  };
}

let activeClient: FirebaseClient | null = null;

function configsMatch(a: FirebaseWebConfig, b: FirebaseWebConfig): boolean {
  return (
    a.apiKey === b.apiKey &&
    a.authDomain === b.authDomain &&
    a.projectId === b.projectId &&
    a.appId === b.appId
  );
}

export async function initFirebaseClient(config: FirebaseWebConfig): Promise<FirebaseClient> {
  if (activeClient && configsMatch(activeClient.config, config)) {
    return activeClient;
  }

  const existing = getApps().find((a) => a.name === CUSTOM_APP_NAME);
  if (existing) {
    activeClient = null;
    await deleteApp(existing);
  }

  const app = initializeApp(config, CUSTOM_APP_NAME);
  const auth = getAuth(app);

  try {
    await setPersistence(auth, browserLocalPersistence);
  } catch {
    // Fallback to default persistence if browser blocks localStorage
  }

  let db: Firestore;
  try {
    db = initializeFirestore(app, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
    });
  } catch {
    db = getFirestore(app);
  }

  activeClient = { app, auth, db, config };
  return activeClient;
}

export async function disposeFirebaseClient(): Promise<void> {
  if (activeClient) {
    const app = activeClient.app;
    activeClient = null;
    await deleteApp(app);
  }
}

export async function consumeRedirectAuth(auth: Auth): Promise<void> {
  try {
    await getRedirectResult(auth);
  } catch {
    // Swallow benign empty redirect results; explicit sign-in errors surface in signInWithGoogle
  }
}

export async function signInWithGoogle(auth: Auth): Promise<void> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  try {
    await signInWithPopup(auth, provider);
  } catch (err) {
    const code = (err as { code?: string })?.code ?? '';
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      await signInWithRedirect(auth, provider);
      return;
    }
    throw err;
  }
}

export async function signOutGoogle(auth: Auth): Promise<void> {
  await firebaseSignOut(auth);
}

export function isPermissionDeniedError(err: unknown): boolean {
  const code = (err as { code?: string })?.code ?? '';
  return code === 'permission-denied' || code.endsWith('/permission-denied');
}

export function subscribeUserGames(
  db: Firestore,
  uid: string,
  onData: (games: GameEntry[]) => void,
  onError: (err: unknown) => void,
): Unsubscribe {
  const gamesRef = collection(db, 'users', uid, 'games');
  return onSnapshot(
    gamesRef,
    (snapshot) => {
      const items: GameEntry[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as Partial<GameEntry>;
        if (!data || typeof data.title !== 'string') return;
        items.push({
          id: docSnap.id,
          title: data.title,
          platform: data.platform === 'switch' ? 'switch' : 'playstation',
          status:
            data.status === 'playing' ||
            data.status === 'completed' ||
            data.status === 'paused' ||
            data.status === 'dropped'
              ? data.status
              : 'completed',
          playedYear: typeof data.playedYear === 'number' ? data.playedYear : null,
          playedMonth: typeof data.playedMonth === 'number' ? data.playedMonth : null,
          rating: typeof data.rating === 'number' ? data.rating : null,
          notes: typeof data.notes === 'string' ? data.notes : '',
          coverUrl: typeof data.coverUrl === 'string' ? data.coverUrl : '',
          createdAt: typeof data.createdAt === 'number' ? data.createdAt : Date.now(),
          updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : Date.now(),
        });
      });
      onData(items);
    },
    (err) => onError(err),
  );
}

export async function upsertCloudGame(
  db: Firestore,
  uid: string,
  game: GameEntry,
): Promise<void> {
  const docRef = doc(db, 'users', uid, 'games', game.id);
  await setDoc(docRef, {
    title: game.title,
    platform: game.platform,
    status: game.status,
    playedYear: game.playedYear,
    playedMonth: game.playedMonth,
    rating: game.rating,
    notes: game.notes,
    coverUrl: game.coverUrl,
    createdAt: game.createdAt,
    updatedAt: game.updatedAt,
  });
}

export async function deleteCloudGame(
  db: Firestore,
  uid: string,
  gameId: string,
): Promise<void> {
  const docRef = doc(db, 'users', uid, 'games', gameId);
  await deleteDoc(docRef);
}

export async function batchUploadGames(
  db: Firestore,
  uid: string,
  games: GameEntry[],
): Promise<void> {
  const CHUNK_SIZE = 400;
  for (let i = 0; i < games.length; i += CHUNK_SIZE) {
    const batch = writeBatch(db);
    const slice = games.slice(i, i + CHUNK_SIZE);
    for (const game of slice) {
      const docRef = doc(db, 'users', uid, 'games', game.id);
      batch.set(docRef, {
        title: game.title,
        platform: game.platform,
        status: game.status,
        playedYear: game.playedYear,
        playedMonth: game.playedMonth,
        rating: game.rating,
        notes: game.notes,
        coverUrl: game.coverUrl,
        createdAt: game.createdAt,
        updatedAt: game.updatedAt,
      });
    }
    await batch.commit();
  }
}
