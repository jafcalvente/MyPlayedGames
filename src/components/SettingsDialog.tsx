import { useEffect, useId, useRef, useState } from 'react';
import { Check, Cloud, Copy, Download, Monitor, Moon, Sun, Upload, X } from 'lucide-react';
import type { Translations } from '../i18n/translations';
import type { FirebaseWebConfig, ThemePreference } from '../types/game';
import { parseFirebaseConfigInput } from '../utils/backup';
import { useDialogLightDismiss } from '../utils/dialog';

export type SettingsTab = 'sync' | 'backup' | 'appearance';

interface SettingsDialogProps {
  isOpen: boolean;
  initialTab?: SettingsTab;
  t: Translations;
  themePreference: ThemePreference;
  resolvedSystemTheme: 'light' | 'dark';
  firebaseSource: 'env' | 'local' | 'none';
  activeProjectId: string | null;
  onChangeTheme: (theme: ThemePreference) => void;
  onSaveFirebaseConfig: (config: FirebaseWebConfig) => void;
  onDisconnectFirebase: () => void;
  onExportJson: () => void;
  onImportJsonFile: (file: File) => void;
  onCopyText: (text: string) => Promise<boolean>;
  onClose: () => void;
}

export function SettingsDialog({
  isOpen,
  initialTab = 'sync',
  t,
  themePreference,
  resolvedSystemTheme,
  firebaseSource,
  activeProjectId,
  onChangeTheme,
  onSaveFirebaseConfig,
  onDisconnectFirebase,
  onExportJson,
  onImportJsonFile,
  onCopyText,
  onClose,
}: SettingsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const headingId = useId();
  const configInputId = useId();
  const configHintId = useId();
  const emailInputId = useId();

  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const [rawConfig, setRawConfig] = useState('');
  const [configError, setConfigError] = useState('');
  const [rulesEmail, setRulesEmail] = useState('tu-correo@gmail.com');
  const [copiedRules, setCopiedRules] = useState(false);

  useDialogLightDismiss(dialogRef, isOpen);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      setTab(initialTab);
      setConfigError('');
      setCopiedRules(false);
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen, initialTab]);

  const sanitizedEmail = rulesEmail.trim().toLowerCase() || 'tu-correo@gmail.com';
  const firestoreRules = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/games/{gameId} {
      allow read, write: if request.auth != null
        && request.auth.uid == userId
        && request.auth.token.email == "${sanitizedEmail}"
        && request.auth.token.email_verified == true;
    }
  }
}`;

  const handleSaveConfig = () => {
    const parsed = parseFirebaseConfigInput(rawConfig);
    if (!parsed) {
      setConfigError(t.firebaseInvalidConfig);
      return;
    }
    setConfigError('');
    setRawConfig('');
    onSaveFirebaseConfig(parsed);
  };

  const handleCopyRules = async () => {
    const ok = await onCopyText(firestoreRules);
    if (ok) {
      setCopiedRules(true);
      window.setTimeout(() => setCopiedRules(false), 2000);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="modal-dialog modal-dialog--settings"
      aria-labelledby={headingId}
      onClose={() => {
        if (dialogRef.current) {
          dialogRef.current.returnValue = '';
        }
        onClose();
      }}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="modal-header">
        <h1 id={headingId} className="modal-title">
          {t.settingsTitle}
        </h1>
        <button
          type="button"
          className="icon-btn"
          onClick={() => dialogRef.current?.close()}
          aria-label={t.close}
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <div className="settings-tabs" role="tablist" aria-label={t.settingsTitle}>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'sync'}
          className={`settings-tab ${tab === 'sync' ? 'is-active' : ''}`}
          onClick={() => setTab('sync')}
        >
          {t.settingsTabSync}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'backup'}
          className={`settings-tab ${tab === 'backup' ? 'is-active' : ''}`}
          onClick={() => setTab('backup')}
        >
          {t.settingsTabBackup}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'appearance'}
          className={`settings-tab ${tab === 'appearance' ? 'is-active' : ''}`}
          onClick={() => setTab('appearance')}
        >
          {t.settingsTabAppearance}
        </button>
      </div>

      <div className="settings-body">
        {tab === 'sync' && (
          <div className="settings-panel">
            <div className="info-card">
              <div className="info-card-row">
                <Cloud size={18} aria-hidden="true" />
                <div>
                  <div className="info-card-title">{t.firebaseStatusLabel}</div>
                  <div className="info-card-sub">
                    {firebaseSource === 'env'
                      ? t.firebaseStatusConfiguredEnv
                      : firebaseSource === 'local'
                        ? t.firebaseStatusConfiguredLocal
                        : t.firebaseStatusUnconfigured}
                  </div>
                  {activeProjectId && (
                    <div className="info-card-meta">
                      {t.firebaseActiveProject(activeProjectId)}
                    </div>
                  )}
                </div>
              </div>
              {firebaseSource === 'local' && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={onDisconnectFirebase}
                >
                  {t.firebaseDisconnect}
                </button>
              )}
            </div>

            <div className="field">
              <label htmlFor={configInputId} className="field-label">
                {t.firebasePasteLabel}
              </label>
              <span id={configHintId} className="field-hint">
                {t.firebasePasteHint}
              </span>
              <textarea
                id={configInputId}
                className="textarea code-textarea"
                rows={5}
                value={rawConfig}
                onChange={(e) => {
                  setRawConfig(e.target.value);
                  if (configError) setConfigError('');
                }}
                placeholder={t.firebasePastePlaceholder}
                aria-describedby={configHintId}
                spellCheck={false}
              />
              {configError && (
                <p className="field-error" role="alert">
                  <span role="img" aria-label={t.errorIconLabel}>
                    ❌
                  </span>{' '}
                  {configError}
                </p>
              )}
              <div className="inline-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleSaveConfig}
                  disabled={!rawConfig.trim()}
                >
                  {t.firebaseSaveConfig}
                </button>
                <span className="field-hint">{t.firebaseAuthTip}</span>
              </div>
            </div>

            <details className="guide-details">
              <summary className="guide-summary">{t.firebaseGuideSummary}</summary>
              <ol className="guide-steps">
                {t.firebaseGuideSteps.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ol>

              <div className="field rules-generator">
                <label htmlFor={emailInputId} className="field-label">
                  {t.firebaseEmailLabel}
                </label>
                <input
                  id={emailInputId}
                  type="email"
                  className="input"
                  value={rulesEmail}
                  onChange={(e) => setRulesEmail(e.target.value)}
                  placeholder={t.firebaseEmailPlaceholder}
                />
                <div className="rules-header">
                  <span className="field-sublabel">{t.firebaseRulesTitle}</span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => void handleCopyRules()}
                  >
                    {copiedRules ? (
                      <>
                        <Check size={14} aria-hidden="true" />
                        <span>{t.copied}</span>
                      </>
                    ) : (
                      <>
                        <Copy size={14} aria-hidden="true" />
                        <span>{t.copy}</span>
                      </>
                    )}
                  </button>
                </div>
                <span className="field-hint">{t.firebaseRulesHint}</span>
                <pre className="code-block">
                  <code>{firestoreRules}</code>
                </pre>
              </div>
            </details>
          </div>
        )}

        {tab === 'backup' && (
          <div className="settings-panel">
            <div className="backup-card">
              <div>
                <h2 className="section-heading">{t.backupExportTitle}</h2>
                <p className="field-hint">{t.backupExportBody}</p>
              </div>
              <button type="button" className="btn btn-primary" onClick={onExportJson}>
                <Download size={16} aria-hidden="true" />
                <span>{t.backupExportButton}</span>
              </button>
            </div>

            <div className="backup-card">
              <div>
                <h2 className="section-heading">{t.backupImportTitle}</h2>
                <p className="field-hint">{t.backupImportBody}</p>
              </div>
              <label className="btn btn-secondary file-btn">
                <Upload size={16} aria-hidden="true" />
                <span>{t.backupImportButton}</span>
                <input
                  type="file"
                  accept="application/json,.json"
                  className="visually-hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onImportJsonFile(file);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
          </div>
        )}

        {tab === 'appearance' && (
          <div className="settings-panel">
            <div>
              <h2 className="section-heading">{t.appearanceTitle}</h2>
              <p className="field-hint">{t.appearanceBody}</p>
            </div>

            <div className="theme-options" role="radiogroup" aria-label={t.appearanceTitle}>
              {(['system', 'light', 'dark'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={themePreference === option}
                  className={`theme-option-btn ${themePreference === option ? 'is-active' : ''}`}
                  onClick={() => onChangeTheme(option)}
                >
                  {option === 'system' ? (
                    <Monitor size={18} aria-hidden="true" />
                  ) : option === 'light' ? (
                    <Sun size={18} aria-hidden="true" />
                  ) : (
                    <Moon size={18} aria-hidden="true" />
                  )}
                  <span>
                    {option === 'system'
                      ? t.themeCurrentSystem(resolvedSystemTheme)
                      : t.themeOptions[option]}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
