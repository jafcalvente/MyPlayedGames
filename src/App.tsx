import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { CloudUpload, Gamepad2, LoaderCircle, Plus, ShieldAlert, Sparkles } from 'lucide-react';
import { ConfirmDeleteDialog } from './components/ConfirmDeleteDialog';
import { FilterBar } from './components/FilterBar';
import { GameCard } from './components/GameCard';
import { GameCoverTile } from './components/GameCoverTile';
import { GameFormDialog, type GameFormData } from './components/GameFormDialog';
import { Header } from './components/Header';
import { SettingsDialog, type SettingsTab } from './components/SettingsDialog';
import { loadSavedLanguage, saveLanguage, translations } from './i18n/translations';
import {
  batchUploadGames,
  clearStoredFirebaseConfig,
  consumeRedirectAuth,
  deleteCloudGame,
  disposeFirebaseClient,
  getActiveFirebaseConfig,
  initFirebaseClient,
  isPermissionDeniedError,
  saveStoredFirebaseConfig,
  signInWithGoogle,
  signOutGoogle,
  subscribeUserGames,
  upsertCloudGame,
  type FirebaseClient,
} from './services/firebase';
import { clearLocalGames, loadLocalGames, saveLocalGames } from './services/localGames';
import type {
  CloudStatus,
  FilterState,
  FirebaseWebConfig,
  GameEntry,
  Language,
  ThemePreference,
  ViewMode,
} from './types/game';
import { exportGamesToJson, mergeGames, parseImportedGames } from './utils/backup';
import { createGameId, filterAndSortGames } from './utils/games';

const THEME_STORAGE_KEY = 'mpg-color-scheme';
const VIEW_MODE_STORAGE_KEY = 'mpg-view-mode';

function loadSavedViewMode(): ViewMode {
  try {
    const saved = localStorage.getItem(VIEW_MODE_STORAGE_KEY);
    if (saved === 'cards' || saved === 'covers') return saved;
  } catch {
    // ignore storage errors
  }
  return 'covers';
}

function loadSavedTheme(): ThemePreference {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore storage errors
  }
  return 'system';
}

function applyThemeMeta(theme: ThemePreference): void {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute('content', theme === 'system' ? 'light dark' : theme);
  }
}

export function App() {
  const [lang, setLang] = useState<Language>(loadSavedLanguage);
  const t = translations[lang];

  const [themePreference, setThemePreference] = useState<ThemePreference>(loadSavedTheme);
  const [systemTheme, setSystemTheme] = useState<'light' | 'dark'>(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light',
  );

  const [configState, setConfigState] = useState(() => getActiveFirebaseConfig());
  const clientRef = useRef<FirebaseClient | null>(null);
  const [cloudStatus, setCloudStatus] = useState<CloudStatus>(() =>
    configState.config ? 'initializing' : 'unconfigured',
  );
  const [user, setUser] = useState<User | null>(null);

  const [localGames, setLocalGames] = useState<GameEntry[]>(loadLocalGames);
  const [cloudGames, setCloudGames] = useState<GameEntry[]>([]);
  const [migrationDismissed, setMigrationDismissed] = useState(false);
  const [migrating, setMigrating] = useState(false);

  const [filter, setFilter] = useState<FilterState>({
    query: '',
    platform: 'all',
    status: 'all',
    sort: 'playedDateDesc',
  });
  const [viewMode, setViewMode] = useState<ViewMode>(loadSavedViewMode);

  const [formOpen, setFormOpen] = useState(false);
  const [editingGame, setEditingGame] = useState<GameEntry | null>(null);
  const [deletingGame, setDeletingGame] = useState<GameEntry | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('sync');
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    saveLanguage(lang);
  }, [lang]);

  useEffect(() => {
    try {
      localStorage.setItem(VIEW_MODE_STORAGE_KEY, viewMode);
    } catch {
      // ignore storage errors
    }
  }, [viewMode]);

  // Keep color-scheme meta & cross-tab preference in sync
  useEffect(() => {
    applyThemeMeta(themePreference);
    try {
      if (themePreference === 'system') localStorage.removeItem(THEME_STORAGE_KEY);
      else localStorage.setItem(THEME_STORAGE_KEY, themePreference);
    } catch {
      // ignore storage errors
    }
  }, [themePreference]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onMqChange = (e: MediaQueryListEvent) => setSystemTheme(e.matches ? 'dark' : 'light');
    mq.addEventListener('change', onMqChange);

    const onStorage = (e: StorageEvent) => {
      if (e.key === THEME_STORAGE_KEY) {
        if (e.newValue === 'light' || e.newValue === 'dark') {
          setThemePreference(e.newValue);
        } else {
          setThemePreference('system');
        }
      }
    };
    window.addEventListener('storage', onStorage);

    return () => {
      mq.removeEventListener('change', onMqChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  // Initialize Firebase Auth + Firestore listener when config is present
  useEffect(() => {
    const activeConfig = configState.config;
    if (!activeConfig) {
      clientRef.current = null;
      setUser(null);
      setCloudGames([]);
      setCloudStatus('unconfigured');
      return;
    }

    let cancelled = false;
    let unsubAuth: (() => void) | null = null;
    let unsubGames: (() => void) | null = null;

    setCloudStatus('initializing');

    void (async () => {
      try {
        const client = await initFirebaseClient(activeConfig);
        if (cancelled) return;
        clientRef.current = client;
        await consumeRedirectAuth(client.auth);

        unsubAuth = onAuthStateChanged(client.auth, (nextUser) => {
          if (cancelled) return;
          if (unsubGames) {
            unsubGames();
            unsubGames = null;
          }

          setUser(nextUser);
          if (!nextUser) {
            setCloudGames([]);
            setCloudStatus('signed-out');
            return;
          }

          setCloudStatus('syncing');
          setMigrationDismissed(false);
          unsubGames = subscribeUserGames(
            client.db,
            nextUser.uid,
            (items) => {
              if (cancelled) return;
              setCloudGames(items);
              setCloudStatus('synced');
            },
            (err) => {
              if (cancelled) return;
              if (isPermissionDeniedError(err)) {
                setCloudGames([]);
                setCloudStatus('access-denied');
              } else {
                setCloudStatus('error');
              }
            },
          );
        });
      } catch {
        if (!cancelled) {
          setCloudStatus('error');
        }
      }
    })();

    return () => {
      cancelled = true;
      if (unsubGames) unsubGames();
      if (unsubAuth) unsubAuth();
    };
  }, [configState.config]);

  const isCloudMode = configState.config !== null;
  const activeGames = isCloudMode ? cloudGames : localGames;

  const visibleGames = useMemo(
    () => filterAndSortGames(activeGames, filter),
    [activeGames, filter],
  );

  const pendingMigrationGames = useMemo(() => {
    if (cloudStatus !== 'synced' || localGames.length === 0 || migrationDismissed) return [];
    const cloudIds = new Set(cloudGames.map((g) => g.id));
    return localGames.filter((g) => !cloudIds.has(g.id));
  }, [cloudStatus, localGames, cloudGames, migrationDismissed]);

  const handleOpenAdd = () => {
    setEditingGame(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (game: GameEntry) => {
    setEditingGame(game);
    setFormOpen(true);
  };

  const handleSaveGame = async (data: GameFormData) => {
    const now = Date.now();
    const entry: GameEntry = editingGame
      ? {
          ...editingGame,
          ...data,
          updatedAt: now,
        }
      : {
          id: createGameId(),
          ...data,
          createdAt: now,
          updatedAt: now,
        };

    if (isCloudMode) {
      const client = clientRef.current;
      if (!client || !user) {
        showToast(t.genericSaveError);
        return;
      }
      try {
        await upsertCloudGame(client.db, user.uid, entry);
        setFormOpen(false);
        setEditingGame(null);
        showToast(editingGame ? t.gameUpdated : t.gameAdded);
      } catch (err) {
        if (isPermissionDeniedError(err)) setCloudStatus('access-denied');
        showToast(t.genericSaveError);
      }
      return;
    }

    const next = editingGame
      ? localGames.map((g) => (g.id === entry.id ? entry : g))
      : [entry, ...localGames];
    setLocalGames(next);
    saveLocalGames(next);
    setFormOpen(false);
    setEditingGame(null);
    showToast(editingGame ? t.gameUpdated : t.gameAdded);
  };

  const handleConfirmDelete = async (game: GameEntry) => {
    if (isCloudMode) {
      const client = clientRef.current;
      if (!client || !user) return;
      try {
        await deleteCloudGame(client.db, user.uid, game.id);
        setDeletingGame(null);
        showToast(t.gameDeleted);
      } catch (err) {
        if (isPermissionDeniedError(err)) setCloudStatus('access-denied');
        showToast(t.genericSaveError);
      }
      return;
    }

    const next = localGames.filter((g) => g.id !== game.id);
    setLocalGames(next);
    saveLocalGames(next);
    setDeletingGame(null);
    showToast(t.gameDeleted);
  };

  const handleSignIn = async () => {
    const client = clientRef.current;
    if (!client) return;
    try {
      await signInWithGoogle(client.auth);
    } catch {
      showToast(t.authError);
    }
  };

  const handleSignOut = async () => {
    const client = clientRef.current;
    if (!client) return;
    try {
      await signOutGoogle(client.auth);
      showToast(t.signedOutToast);
    } catch {
      showToast(t.authError);
    }
  };

  const handleSaveFirebaseConfig = (config: FirebaseWebConfig) => {
    saveStoredFirebaseConfig(config);
    setConfigState(getActiveFirebaseConfig());
    showToast(t.firebaseSavedToast);
  };

  const handleDisconnectFirebase = async () => {
    clearStoredFirebaseConfig();
    await disposeFirebaseClient();
    setConfigState(getActiveFirebaseConfig());
    showToast(t.firebaseDisconnectedToast);
  };

  const handleMigrateLocalGames = async () => {
    const client = clientRef.current;
    if (!client || !user || pendingMigrationGames.length === 0) return;
    setMigrating(true);
    try {
      await batchUploadGames(client.db, user.uid, pendingMigrationGames);
      const count = pendingMigrationGames.length;
      clearLocalGames();
      setLocalGames([]);
      showToast(t.migrationSuccess(count));
    } catch {
      showToast(t.genericSaveError);
    } finally {
      setMigrating(false);
    }
  };

  const handleExportJson = () => {
    const json = exportGamesToJson(activeGames);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `my-played-games-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(t.backupExportSuccess(activeGames.length));
  };

  const handleImportJsonFile = async (file: File) => {
    try {
      const text = await file.text();
      const { games: incoming, skipped } = parseImportedGames(text);
      const { merged, addedCount, updatedCount } = mergeGames(activeGames, incoming);

      if (isCloudMode) {
        const client = clientRef.current;
        if (!client || !user) {
          showToast(t.genericSaveError);
          return;
        }
        await batchUploadGames(client.db, user.uid, incoming);
      } else {
        setLocalGames(merged);
        saveLocalGames(merged);
      }
      showToast(t.backupImportSuccess(addedCount, updatedCount, skipped));
    } catch {
      showToast(t.backupImportInvalid);
    }
  };

  const handleCopyText = async (text: string): Promise<boolean> => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      showToast(t.clipboardError);
      return false;
    }
  };

  const openSettings = (tab: SettingsTab = 'sync') => {
    setSettingsTab(tab);
    setSettingsOpen(true);
  };

  const canShowLibrary =
    !isCloudMode || cloudStatus === 'synced' || cloudStatus === 'syncing' || cloudStatus === 'error';

  const hasActiveFilters =
    filter.query.trim() !== '' || filter.platform !== 'all' || filter.status !== 'all';

  return (
    <div className="app-shell">
      <Header
        t={t}
        lang={lang}
        onLanguageChange={setLang}
        cloudStatus={cloudStatus}
        userEmail={user?.email ?? null}
        userPhotoUrl={user?.photoURL ?? null}
        onSignIn={() => void handleSignIn()}
        onSignOut={() => void handleSignOut()}
        onOpenSettings={() => openSettings('sync')}
      />

      <main className="container main-content">
        {cloudStatus === 'unconfigured' && (
          <div className="banner banner--info">
            <Sparkles size={18} className="banner-icon" aria-hidden="true" />
            <div className="banner-copy">
              <strong>{t.cloudBannerTitle}</strong>
              <span>{t.cloudBannerBody}</span>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => openSettings('sync')}
            >
              {t.configureFirebase}
            </button>
          </div>
        )}

        {pendingMigrationGames.length > 0 && (
          <div className="banner banner--accent">
            <CloudUpload size={18} className="banner-icon" aria-hidden="true" />
            <div className="banner-copy">
              <strong>{t.migrationTitle(pendingMigrationGames.length)}</strong>
              <span>{t.migrationBody}</span>
            </div>
            <div className="banner-actions">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setMigrationDismissed(true)}
                disabled={migrating}
              >
                {t.dismiss}
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => void handleMigrateLocalGames()}
                disabled={migrating}
              >
                {migrating ? t.uploading : t.uploadLocalGames}
              </button>
            </div>
          </div>
        )}

        {cloudStatus === 'initializing' && (
          <section className="empty-state">
            <LoaderCircle size={32} className="spin" aria-hidden="true" />
            <p className="empty-body">{t.connecting}</p>
          </section>
        )}

        {cloudStatus === 'signed-out' && (
          <section className="empty-state empty-state--auth">
            <span className="empty-icon" aria-hidden="true">
              <Gamepad2 size={36} />
            </span>
            <h1 className="empty-title">{t.signedOutTitle}</h1>
            <p className="empty-body">{t.signedOutBody}</p>
            <div className="empty-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void handleSignIn()}
              >
                {t.signInWithGoogle}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => openSettings('sync')}
              >
                {t.settings}
              </button>
            </div>
          </section>
        )}

        {cloudStatus === 'access-denied' && (
          <section className="empty-state empty-state--danger">
            <span className="empty-icon empty-icon--danger" aria-hidden="true">
              <ShieldAlert size={36} />
            </span>
            <h1 className="empty-title">{t.accessDeniedTitle}</h1>
            <p className="empty-body">{t.accessDeniedBody(user?.email ?? '')}</p>
            <div className="empty-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void handleSignOut()}
              >
                {t.signOutSwitchAccount}
              </button>
            </div>
          </section>
        )}

        {canShowLibrary && (
          <>
            <FilterBar
              t={t}
              filter={filter}
              viewMode={viewMode}
              onViewModeChange={setViewMode}
              shownCount={visibleGames.length}
              totalCount={activeGames.length}
              onChange={(next) => setFilter((prev) => ({ ...prev, ...next }))}
              onClear={() =>
                setFilter((prev) => ({ ...prev, query: '', platform: 'all', status: 'all' }))
              }
              onAddGame={handleOpenAdd}
            />

            {activeGames.length === 0 ? (
              <section className="empty-state">
                <span className="empty-icon" aria-hidden="true">
                  <Gamepad2 size={34} />
                </span>
                <h1 className="empty-title">{t.emptyLibraryTitle}</h1>
                <p className="empty-body">{t.emptyLibraryBody}</p>
                <button type="button" className="btn btn-primary" onClick={handleOpenAdd}>
                  <Plus size={18} aria-hidden="true" />
                  <span>{t.addGame}</span>
                </button>
              </section>
            ) : visibleGames.length === 0 && hasActiveFilters ? (
              <section className="empty-state">
                <h2 className="empty-title">{t.emptyFilterTitle}</h2>
                <p className="empty-body">{t.emptyFilterBody}</p>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() =>
                    setFilter((prev) => ({ ...prev, query: '', platform: 'all', status: 'all' }))
                  }
                >
                  {t.clearFilters}
                </button>
              </section>
            ) : viewMode === 'covers' ? (
              <section className="covers-grid" aria-label={t.viewModeCovers}>
                {visibleGames.map((game) => (
                  <GameCoverTile
                    key={game.id}
                    game={game}
                    t={t}
                    onSelect={handleOpenEdit}
                  />
                ))}
              </section>
            ) : (
              <section className="games-grid" aria-label={t.viewModeCards}>
                {visibleGames.map((game) => (
                  <GameCard
                    key={game.id}
                    game={game}
                    lang={lang}
                    t={t}
                    onEdit={handleOpenEdit}
                    onDelete={setDeletingGame}
                  />
                ))}
              </section>
            )}
          </>
        )}
      </main>

      {canShowLibrary && (
        <button
          type="button"
          className="fab"
          onClick={handleOpenAdd}
          aria-label={t.addGame}
          title={t.addGame}
        >
          <Plus size={24} aria-hidden="true" />
        </button>
      )}

      <GameFormDialog
        isOpen={formOpen}
        editingGame={editingGame}
        lang={lang}
        t={t}
        onClose={() => {
          setFormOpen(false);
          setEditingGame(null);
        }}
        onSubmit={handleSaveGame}
        onDeleteRequest={(game) => {
          setFormOpen(false);
          setEditingGame(null);
          setDeletingGame(game);
        }}
      />

      <ConfirmDeleteDialog
        game={deletingGame}
        t={t}
        onCancel={() => setDeletingGame(null)}
        onConfirm={(game) => void handleConfirmDelete(game)}
      />

      <SettingsDialog
        isOpen={settingsOpen}
        initialTab={settingsTab}
        t={t}
        themePreference={themePreference}
        resolvedSystemTheme={systemTheme}
        firebaseSource={configState.source}
        activeProjectId={configState.config?.projectId ?? null}
        onChangeTheme={setThemePreference}
        onSaveFirebaseConfig={handleSaveFirebaseConfig}
        onDisconnectFirebase={() => void handleDisconnectFirebase()}
        onExportJson={handleExportJson}
        onImportJsonFile={(file) => void handleImportJsonFile(file)}
        onCopyText={handleCopyText}
        onClose={() => setSettingsOpen(false)}
      />

      <div className="toast-region" aria-live="polite" role="status">
        {toast && <div className="toast">{toast}</div>}
      </div>
    </div>
  );
}

export default App;
