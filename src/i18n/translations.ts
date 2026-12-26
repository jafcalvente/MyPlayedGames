import type { GameStatus, Language, Platform, SortOption, ThemePreference } from '../types/game';

export interface Translations {
  appName: string;
  appTagline: string;
  languageToggleLabel: string;
  settings: string;
  addGame: string;
  editGame: string;
  deleteGame: string;
  save: string;
  cancel: string;
  close: string;
  clear: string;
  copy: string;
  copied: string;

  // Auth & sync
  signInWithGoogle: string;
  signOut: string;
  localMode: string;
  synced: string;
  syncing: string;
  connecting: string;
  syncError: string;
  accessDeniedTitle: string;
  accessDeniedBody: (email: string) => string;
  signOutSwitchAccount: string;
  cloudBannerTitle: string;
  cloudBannerBody: string;
  configureFirebase: string;

  // Local migration banner
  migrationTitle: (count: number) => string;
  migrationBody: string;
  uploadLocalGames: string;
  dismiss: string;
  uploading: string;
  migrationSuccess: (count: number) => string;

  // Stats
  statsTotal: string;
  statsPlayStation: string;
  statsSwitch: string;
  statsCompleted: string;

  // Filters & sorting
  searchPlaceholder: string;
  searchLabel: string;
  filterPlatformAll: string;
  filterStatusLabel: string;
  filterStatusAll: string;
  sortLabel: string;
  sortOptions: Record<SortOption, string>;
  clearFilters: string;
  resultsCount: (shown: number, total: number) => string;
  viewModeLabel: string;
  viewModeCards: string;
  viewModeCovers: string;

  // Platforms & statuses
  platforms: Record<Platform, string>;
  statuses: Record<GameStatus, string>;

  // Empty states
  emptyLibraryTitle: string;
  emptyLibraryBody: string;
  emptyFilterTitle: string;
  emptyFilterBody: string;
  signedOutTitle: string;
  signedOutBody: string;
  noDateLabel: string;
  noRatingLabel: string;

  // Card actions
  editAction: (title: string) => string;
  deleteAction: (title: string) => string;
  ratingOutOfFive: (rating: number) => string;

  // Form dialog
  formTitleLabel: string;
  formTitlePlaceholder: string;
  formTitleHint: string;
  formTitleError: string;
  formPlatformLabel: string;
  formStatusLabel: string;
  formDateLabel: string;
  formYearLabel: string;
  formYearPlaceholder: string;
  formMonthLabel: string;
  formMonthNone: string;
  formRatingLabel: string;
  formRatingClear: string;
  formCoverLabel: string;
  formCoverUrlTab: string;
  formCoverUploadTab: string;
  formCoverUrlPlaceholder: string;
  formCoverUrlHint: string;
  formCoverUrlError: string;
  formCoverUploadButton: string;
  formCoverUploadHint: string;
  formCoverRemove: string;
  formCoverCompressing: string;
  formCoverError: string;
  formCoverPreviewAlt: string;
  formNotesLabel: string;
  formNotesPlaceholder: string;
  saving: string;

  // Autocomplete & cover lookup
  searchingGames: string;
  suggestionsLabel: string;
  suggestionsAttribution: string;
  findCoverButton: string;
  findingCovers: string;
  noCoversFound: string;
  coverPickerHint: string;

  // Confirm delete dialog
  confirmDeleteTitle: string;
  confirmDeleteBody: (title: string) => string;
  confirmDeleteButton: string;

  // Settings dialog
  settingsTitle: string;
  settingsTabSync: string;
  settingsTabBackup: string;
  settingsTabAppearance: string;

  // Settings - Firebase sync
  firebaseStatusLabel: string;
  firebaseStatusUnconfigured: string;
  firebaseStatusConfiguredEnv: string;
  firebaseStatusConfiguredLocal: string;
  firebasePasteLabel: string;
  firebasePasteHint: string;
  firebasePastePlaceholder: string;
  firebaseInvalidConfig: string;
  firebaseSaveConfig: string;
  firebaseSavedToast: string;
  firebaseDisconnect: string;
  firebaseDisconnectedToast: string;
  firebaseGuideSummary: string;
  firebaseGuideSteps: string[];
  firebaseEmailLabel: string;
  firebaseEmailPlaceholder: string;
  firebaseRulesTitle: string;
  firebaseRulesHint: string;
  firebaseAuthTip: string;
  firebaseActiveProject: (projectId: string) => string;

  // Settings - Backup
  backupExportTitle: string;
  backupExportBody: string;
  backupExportButton: string;
  backupImportTitle: string;
  backupImportBody: string;
  backupImportButton: string;
  backupImportInvalid: string;
  backupImportSuccess: (added: number, updated: number, skipped: number) => string;
  backupExportSuccess: (count: number) => string;

  // Settings - Appearance
  appearanceTitle: string;
  appearanceBody: string;
  themeOptions: Record<ThemePreference, string>;
  themeCurrentSystem: (resolved: 'light' | 'dark') => string;

  // Toasts & errors
  gameAdded: string;
  gameUpdated: string;
  gameDeleted: string;
  genericSaveError: string;
  authError: string;
  clipboardError: string;
  signedInAs: (email: string) => string;
  signedOutToast: string;
  errorIconLabel: string;
}

export const translations: Record<Language, Translations> = {
  es: {
    appName: 'MyPlayedGames',
    appTagline: 'Mis juegos jugados de PlayStation y Switch',
    languageToggleLabel: 'Idioma',
    settings: 'Ajustes',
    addGame: 'Añadir juego',
    editGame: 'Editar juego',
    deleteGame: 'Eliminar',
    save: 'Guardar',
    cancel: 'Cancelar',
    close: 'Cerrar',
    clear: 'Limpiar',
    copy: 'Copiar',
    copied: 'Copiado',

    signInWithGoogle: 'Iniciar sesión con Google',
    signOut: 'Cerrar sesión',
    localMode: 'Modo local',
    synced: 'Sincronizado',
    syncing: 'Sincronizando…',
    connecting: 'Conectando…',
    syncError: 'Error de sincronización',
    accessDeniedTitle: 'Cuenta no autorizada',
    accessDeniedBody: (email) =>
      `Has iniciado sesión como ${email}, pero las reglas de seguridad de Firestore solo permiten el acceso a la cuenta autorizada.`,
    signOutSwitchAccount: 'Cerrar sesión y cambiar de cuenta',
    cloudBannerTitle: 'Sincroniza tus juegos entre el Mac y el móvil',
    cloudBannerBody:
      'Ahora mismo tus juegos se guardan solo en este navegador. Configura Firebase gratis (Plan Spark) para iniciar sesión con tu cuenta de Google y sincronizar en privado.',
    configureFirebase: 'Configurar Google / Firebase',

    migrationTitle: (count) =>
      count === 1
        ? 'Tienes 1 juego guardado en local'
        : `Tienes ${count} juegos guardados en local`,
    migrationBody: '¿Quieres subirlos a tu cuenta privada de Firebase para verlos en todos tus dispositivos?',
    uploadLocalGames: 'Subir a la nube',
    dismiss: 'Más tarde',
    uploading: 'Subiendo…',
    migrationSuccess: (count) =>
      count === 1 ? 'Se subió 1 juego a Firebase' : `Se subieron ${count} juegos a Firebase`,

    statsTotal: 'Total',
    statsPlayStation: 'PlayStation',
    statsSwitch: 'Switch',
    statsCompleted: 'Terminados',

    searchPlaceholder: 'Buscar por título o notas…',
    searchLabel: 'Buscar juegos',
    filterPlatformAll: 'Todas',
    filterStatusLabel: 'Estado',
    filterStatusAll: 'Todos los estados',
    sortLabel: 'Ordenar',
    sortOptions: {
      playedDateDesc: 'Fecha jugado (recientes)',
      updatedAtDesc: 'Última edición',
      ratingDesc: 'Mayor puntuación',
      titleAsc: 'Título (A–Z)',
    },
    clearFilters: 'Limpiar filtros',
    resultsCount: (shown, total) => `${shown} de ${total}`,
    viewModeLabel: 'Modo de visualización',
    viewModeCards: 'Vista detallada',
    viewModeCovers: 'Vista carátulas',

    platforms: {
      playstation: 'PlayStation',
      switch: 'Switch',
    },
    statuses: {
      playing: 'Jugando',
      completed: 'Terminado',
      paused: 'En pausa',
      dropped: 'Abandonado',
    },

    emptyLibraryTitle: 'Aún no has registrado ningún juego',
    emptyLibraryBody:
      'Añade tu primer juego de PlayStation o Switch para llevar un recuerdo ordenado de lo que vas jugando.',
    emptyFilterTitle: 'No hay juegos que coincidan',
    emptyFilterBody: 'Prueba a cambiar la búsqueda o a limpiar los filtros seleccionados.',
    signedOutTitle: 'Tu biblioteca privada te espera',
    signedOutBody:
      'Inicia sesión con tu cuenta de Google para acceder a tus juegos sincronizados en tu Mac y tu móvil.',
    noDateLabel: 'Sin fecha',
    noRatingLabel: 'Sin valorar',

    editAction: (title) => `Editar ${title}`,
    deleteAction: (title) => `Eliminar ${title}`,
    ratingOutOfFive: (rating) => `${rating} de 5 estrellas`,

    formTitleLabel: 'Título del juego',
    formTitlePlaceholder: 'Ej. The Legend of Zelda: Tears of the Kingdom',
    formTitleHint: 'Obligatorio. Escribe el nombre como quieras recordarlo.',
    formTitleError: 'Introduce el título del juego.',
    formPlatformLabel: 'Plataforma',
    formStatusLabel: 'Estado',
    formDateLabel: '¿Cuándo lo jugaste? (opcional)',
    formYearLabel: 'Año',
    formYearPlaceholder: 'Ej. 2026',
    formMonthLabel: 'Mes',
    formMonthNone: 'Sin mes',
    formRatingLabel: 'Puntuación (opcional)',
    formRatingClear: 'Quitar puntuación',
    formCoverLabel: 'Carátula / imagen (opcional)',
    formCoverUrlTab: 'URL de imagen',
    formCoverUploadTab: 'Subir imagen',
    formCoverUrlPlaceholder: 'https://…',
    formCoverUrlHint: 'Pega un enlace directo https:// a la carátula.',
    formCoverUrlError: 'Usa una URL válida que empiece por https:// o http://.',
    formCoverUploadButton: 'Elegir imagen del dispositivo',
    formCoverUploadHint: 'Se comprime automáticamente a miniatura ligera (WebP) para sincronizar rápido.',
    formCoverRemove: 'Quitar carátula',
    formCoverCompressing: 'Comprimiendo imagen…',
    formCoverError: 'No se pudo procesar la imagen. Prueba con otro archivo JPG, PNG o WebP.',
    formCoverPreviewAlt: 'Vista previa de la carátula',
    formNotesLabel: 'Notas / recuerdos',
    formNotesPlaceholder: 'Qué te pareció, con quién jugaste, si conseguiste el platino…',
    saving: 'Guardando…',

    searchingGames: 'Buscando juegos…',
    suggestionsLabel: 'Sugerencias de juegos',
    suggestionsAttribution: 'Títulos y carátulas vía Wikipedia',
    findCoverButton: 'Buscar carátula automáticamente',
    findingCovers: 'Buscando carátulas…',
    noCoversFound: 'No se encontraron carátulas para este título.',
    coverPickerHint: 'Toca una carátula para usarla:',

    confirmDeleteTitle: '¿Eliminar este juego?',
    confirmDeleteBody: (title) => `Se eliminará «${title}» de tu registro de juegos.`,
    confirmDeleteButton: 'Eliminar juego',

    settingsTitle: 'Ajustes',
    settingsTabSync: 'Cuenta y Firebase',
    settingsTabBackup: 'Copia JSON',
    settingsTabAppearance: 'Apariencia',

    firebaseStatusLabel: 'Estado de la conexión',
    firebaseStatusUnconfigured: 'Sin configurar (usando almacenamiento local)',
    firebaseStatusConfiguredEnv: 'Configurado en el despliegue',
    firebaseStatusConfiguredLocal: 'Configurado en este navegador',
    firebasePasteLabel: 'Configuración web de Firebase',
    firebasePasteHint:
      'Pega el objeto firebaseConfig (JSON o JavaScript copiado directamente desde Firebase Console).',
    firebasePastePlaceholder: 'const firebaseConfig = {\n  apiKey: "...",\n  authDomain: "...",\n  projectId: "...",\n  appId: "..."\n};',
    firebaseInvalidConfig:
      'No se encontraron apiKey, authDomain, projectId y appId válidos. Revisa el texto pegado.',
    firebaseSaveConfig: 'Guardar y conectar',
    firebaseSavedToast: 'Firebase configurado correctamente',
    firebaseDisconnect: 'Desconectar Firebase',
    firebaseDisconnectedToast: 'Firebase desconectado (volviendo a modo local)',
    firebaseGuideSummary: 'Ver guía rápida de configuración (5 min, gratis sin tarjeta)',
    firebaseGuideSteps: [
      'Crea un proyecto en console.firebase.google.com (plan Spark gratuito, no pide tarjeta).',
      'Ve a Authentication → Sign-in method y activa «Google».',
      'En Authentication → Settings → Authorized domains añade jafcalvente.github.io (localhost ya viene incluido).',
      'Ve a Firestore Database → Create database (modo producción) y pega la regla de seguridad de abajo en la pestaña Rules.',
      'Ve a Project settings → General → Tus apps (</>) y copia el objeto firebaseConfig aquí arriba (o guárdalo como variables VITE_FIREBASE_* en GitHub Actions para que funcione en todos tus dispositivos sin pegarlo).',
    ],
    firebaseEmailLabel: 'Tu correo de Gmail para generar la regla privada',
    firebaseEmailPlaceholder: 'tu-correo@gmail.com',
    firebaseRulesTitle: 'Reglas de seguridad de Firestore (solo tu Gmail)',
    firebaseRulesHint: 'Copia y publica estas reglas en Firestore → Rules para impedir el acceso a cualquier otra cuenta.',
    firebaseAuthTip:
      'Al guardar la configuración se activará la sesión persistente de Google en este navegador.',
    firebaseActiveProject: (projectId) => `Proyecto activo: ${projectId}`,

    backupExportTitle: 'Exportar copia de seguridad',
    backupExportBody: 'Descarga todos tus juegos (con sus notas y carátulas) en un archivo JSON.',
    backupExportButton: 'Descargar JSON',
    backupImportTitle: 'Importar copia de seguridad',
    backupImportBody: 'Combina un archivo JSON exportado previamente con tu lista actual.',
    backupImportButton: 'Seleccionar archivo JSON',
    backupImportInvalid: 'El archivo no tiene un formato JSON válido de MyPlayedGames.',
    backupImportSuccess: (added, updated, skipped) => {
      const base = `Importación completada: ${added} añadidos, ${updated} actualizados`;
      return skipped > 0 ? `${base}, ${skipped} omitidos.` : `${base}.`;
    },
    backupExportSuccess: (count) => `Exportados ${count} juegos a JSON.`,

    appearanceTitle: 'Tema de color',
    appearanceBody: 'Elige si prefieres seguir el ajuste de tu dispositivo o fijar modo claro u oscuro.',
    themeOptions: {
      system: 'Sistema',
      light: 'Claro',
      dark: 'Oscuro',
    },
    themeCurrentSystem: (resolved) =>
      resolved === 'dark' ? 'Sistema (ahora oscuro)' : 'Sistema (ahora claro)',

    gameAdded: 'Juego añadido',
    gameUpdated: 'Juego actualizado',
    gameDeleted: 'Juego eliminado',
    genericSaveError: 'No se pudo guardar el cambio. Comprueba tu conexión.',
    authError: 'No se pudo completar el inicio de sesión con Google.',
    clipboardError: 'No se pudo copiar automáticamente.',
    signedInAs: (email) => `Conectado como ${email}`,
    signedOutToast: 'Sesión cerrada',
    errorIconLabel: 'Error',
  },
  en: {
    appName: 'MyPlayedGames',
    appTagline: 'My played PlayStation & Switch games',
    languageToggleLabel: 'Language',
    settings: 'Settings',
    addGame: 'Add game',
    editGame: 'Edit game',
    deleteGame: 'Delete',
    save: 'Save',
    cancel: 'Cancel',
    close: 'Close',
    clear: 'Clear',
    copy: 'Copy',
    copied: 'Copied',

    signInWithGoogle: 'Sign in with Google',
    signOut: 'Sign out',
    localMode: 'Local mode',
    synced: 'Synced',
    syncing: 'Syncing…',
    connecting: 'Connecting…',
    syncError: 'Sync error',
    accessDeniedTitle: 'Account not authorized',
    accessDeniedBody: (email) =>
      `You are signed in as ${email}, but the Firestore security rules only allow the authorized account.`,
    signOutSwitchAccount: 'Sign out and switch account',
    cloudBannerTitle: 'Sync your games across desktop and mobile',
    cloudBannerBody:
      'Your games are currently saved only in this browser. Set up free Firebase (Spark plan) to sign in with Google and sync privately.',
    configureFirebase: 'Configure Google / Firebase',

    migrationTitle: (count) =>
      count === 1 ? 'You have 1 local game saved' : `You have ${count} local games saved`,
    migrationBody: 'Would you like to upload them to your private Firebase account to see them on every device?',
    uploadLocalGames: 'Upload to cloud',
    dismiss: 'Later',
    uploading: 'Uploading…',
    migrationSuccess: (count) =>
      count === 1 ? 'Uploaded 1 game to Firebase' : `Uploaded ${count} games to Firebase`,

    statsTotal: 'Total',
    statsPlayStation: 'PlayStation',
    statsSwitch: 'Switch',
    statsCompleted: 'Completed',

    searchPlaceholder: 'Search by title or notes…',
    searchLabel: 'Search games',
    filterPlatformAll: 'All',
    filterStatusLabel: 'Status',
    filterStatusAll: 'All statuses',
    sortLabel: 'Sort',
    sortOptions: {
      playedDateDesc: 'Played date (newest)',
      updatedAtDesc: 'Last updated',
      ratingDesc: 'Highest rating',
      titleAsc: 'Title (A–Z)',
    },
    clearFilters: 'Clear filters',
    resultsCount: (shown, total) => `${shown} of ${total}`,
    viewModeLabel: 'View mode',
    viewModeCards: 'Detailed view',
    viewModeCovers: 'Cover gallery',

    platforms: {
      playstation: 'PlayStation',
      switch: 'Switch',
    },
    statuses: {
      playing: 'Playing',
      completed: 'Completed',
      paused: 'Paused',
      dropped: 'Dropped',
    },

    emptyLibraryTitle: 'No games logged yet',
    emptyLibraryBody:
      'Add your first PlayStation or Switch game to keep a tidy log of everything you have played.',
    emptyFilterTitle: 'No matching games',
    emptyFilterBody: 'Try adjusting your search or clearing the active filters.',
    signedOutTitle: 'Your private library is waiting',
    signedOutBody:
      'Sign in with your Google account to access your synced games on both desktop and mobile.',
    noDateLabel: 'No date',
    noRatingLabel: 'Unrated',

    editAction: (title) => `Edit ${title}`,
    deleteAction: (title) => `Delete ${title}`,
    ratingOutOfFive: (rating) => `${rating} out of 5 stars`,

    formTitleLabel: 'Game title',
    formTitlePlaceholder: 'e.g. The Legend of Zelda: Tears of the Kingdom',
    formTitleHint: 'Required. Enter the name however you want to remember it.',
    formTitleError: 'Please enter the game title.',
    formPlatformLabel: 'Platform',
    formStatusLabel: 'Status',
    formDateLabel: 'When did you play it? (optional)',
    formYearLabel: 'Year',
    formYearPlaceholder: 'e.g. 2026',
    formMonthLabel: 'Month',
    formMonthNone: 'No month',
    formRatingLabel: 'Rating (optional)',
    formRatingClear: 'Clear rating',
    formCoverLabel: 'Cover / image (optional)',
    formCoverUrlTab: 'Image URL',
    formCoverUploadTab: 'Upload image',
    formCoverUrlPlaceholder: 'https://…',
    formCoverUrlHint: 'Paste a direct https:// link to the cover image.',
    formCoverUrlError: 'Enter a valid URL starting with https:// or http://.',
    formCoverUploadButton: 'Choose image from device',
    formCoverUploadHint: 'Automatically compressed to a lightweight WebP thumbnail for fast sync.',
    formCoverRemove: 'Remove cover',
    formCoverCompressing: 'Compressing image…',
    formCoverError: 'Could not process the image. Try another JPG, PNG, or WebP file.',
    formCoverPreviewAlt: 'Cover preview',
    formNotesLabel: 'Notes / memories',
    formNotesPlaceholder: 'Thoughts, who you played with, platinum trophy notes…',
    saving: 'Saving…',

    searchingGames: 'Searching games…',
    suggestionsLabel: 'Game suggestions',
    suggestionsAttribution: 'Titles & covers via Wikipedia',
    findCoverButton: 'Find cover automatically',
    findingCovers: 'Finding covers…',
    noCoversFound: 'No covers found for this title.',
    coverPickerHint: 'Tap a cover to use it:',

    confirmDeleteTitle: 'Delete this game?',
    confirmDeleteBody: (title) => `"${title}" will be removed from your game log.`,
    confirmDeleteButton: 'Delete game',

    settingsTitle: 'Settings',
    settingsTabSync: 'Account & Firebase',
    settingsTabBackup: 'JSON Backup',
    settingsTabAppearance: 'Appearance',

    firebaseStatusLabel: 'Connection status',
    firebaseStatusUnconfigured: 'Not configured (using local storage)',
    firebaseStatusConfiguredEnv: 'Configured via deployment environment',
    firebaseStatusConfiguredLocal: 'Configured in this browser',
    firebasePasteLabel: 'Firebase web configuration',
    firebasePasteHint:
      'Paste the firebaseConfig object (JSON or JavaScript snippet copied straight from Firebase Console).',
    firebasePastePlaceholder: 'const firebaseConfig = {\n  apiKey: "...",\n  authDomain: "...",\n  projectId: "...",\n  appId: "..."\n};',
    firebaseInvalidConfig:
      'Could not find valid apiKey, authDomain, projectId, and appId fields. Check the pasted snippet.',
    firebaseSaveConfig: 'Save & connect',
    firebaseSavedToast: 'Firebase configured successfully',
    firebaseDisconnect: 'Disconnect Firebase',
    firebaseDisconnectedToast: 'Firebase disconnected (back to local mode)',
    firebaseGuideSummary: 'View quick setup guide (5 min, free without card)',
    firebaseGuideSteps: [
      'Create a project at console.firebase.google.com (free Spark plan, no card required).',
      'Go to Authentication → Sign-in method and enable "Google".',
      'In Authentication → Settings → Authorized domains, add jafcalvente.github.io (localhost is already included).',
      'Go to Firestore Database → Create database (production mode) and paste the security rule below in Rules.',
      'Go to Project settings → General → Your apps (</>) and paste the firebaseConfig snippet above (or set VITE_FIREBASE_* GitHub Actions variables so every device connects automatically).',
    ],
    firebaseEmailLabel: 'Your Gmail address to generate the private rule',
    firebaseEmailPlaceholder: 'you@gmail.com',
    firebaseRulesTitle: 'Firestore security rules (your Gmail only)',
    firebaseRulesHint: 'Copy and publish these rules in Firestore → Rules to block every other account.',
    firebaseAuthTip:
      'Saving the config enables persistent Google Sign-In in this browser.',
    firebaseActiveProject: (projectId) => `Active project: ${projectId}`,

    backupExportTitle: 'Export backup',
    backupExportBody: 'Download all your games (including notes and covers) as a JSON file.',
    backupExportButton: 'Download JSON',
    backupImportTitle: 'Import backup',
    backupImportBody: 'Merge a previously exported JSON file into your current library.',
    backupImportButton: 'Choose JSON file',
    backupImportInvalid: 'The file is not a valid MyPlayedGames JSON backup.',
    backupImportSuccess: (added, updated, skipped) => {
      const base = `Import complete: ${added} added, ${updated} updated`;
      return skipped > 0 ? `${base}, ${skipped} skipped.` : `${base}.`;
    },
    backupExportSuccess: (count) => `Exported ${count} games to JSON.`,

    appearanceTitle: 'Color theme',
    appearanceBody: 'Choose whether to follow your device setting or pin light or dark mode.',
    themeOptions: {
      system: 'System',
      light: 'Light',
      dark: 'Dark',
    },
    themeCurrentSystem: (resolved) =>
      resolved === 'dark' ? 'System (currently dark)' : 'System (currently light)',

    gameAdded: 'Game added',
    gameUpdated: 'Game updated',
    gameDeleted: 'Game deleted',
    genericSaveError: 'Could not save the change. Check your connection.',
    authError: 'Could not complete Google Sign-In.',
    clipboardError: 'Could not copy automatically.',
    signedInAs: (email) => `Signed in as ${email}`,
    signedOutToast: 'Signed out',
    errorIconLabel: 'Error',
  },
};

export const LANG_STORAGE_KEY = 'mpg-lang';

export function loadSavedLanguage(): Language {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'es' || saved === 'en') return saved;
  } catch {
    // ignore storage errors
  }
  return 'es';
}

export function saveLanguage(lang: Language): void {
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // ignore storage errors
  }
}

export function getMonthOptions(lang: Language): Array<{ value: number; label: string }> {
  const locale = lang === 'es' ? 'es-ES' : 'en-US';
  const formatter = new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' });
  return Array.from({ length: 12 }, (_, idx) => {
    const raw = formatter.format(new Date(Date.UTC(2024, idx, 15)));
    return {
      value: idx + 1,
      label: raw.charAt(0).toUpperCase() + raw.slice(1),
    };
  });
}
