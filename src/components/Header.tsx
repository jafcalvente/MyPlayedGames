import {
  Cloud,
  CloudOff,
  Gamepad2,
  LoaderCircle,
  LogOut,
  Settings,
  ShieldAlert,
} from 'lucide-react';
import type { Translations } from '../i18n/translations';
import type { CloudStatus, Language } from '../types/game';

interface HeaderProps {
  t: Translations;
  lang: Language;
  onLanguageChange: (lang: Language) => void;
  cloudStatus: CloudStatus;
  userEmail: string | null;
  userPhotoUrl: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onOpenSettings: () => void;
}

export function Header({
  t,
  lang,
  onLanguageChange,
  cloudStatus,
  userEmail,
  userPhotoUrl,
  onSignIn,
  onSignOut,
  onOpenSettings,
}: HeaderProps) {
  return (
    <header className="app-header">
      <div className="container header-inner">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <Gamepad2 size={22} />
          </span>
          <div className="brand-text">
            <span className="brand-title">{t.appName}</span>
            <span className="brand-tagline">{t.appTagline}</span>
          </div>
        </div>

        <div className="header-actions">
          {cloudStatus === 'unconfigured' && (
            <button
              type="button"
              className="status-pill status-pill--local"
              onClick={onOpenSettings}
            >
              <CloudOff size={15} aria-hidden="true" />
              <span className="status-pill-text">{t.localMode}</span>
            </button>
          )}

          {cloudStatus === 'initializing' && (
            <span className="status-pill status-pill--neutral">
              <LoaderCircle size={15} className="spin" aria-hidden="true" />
              <span className="status-pill-text">{t.connecting}</span>
            </span>
          )}

          {cloudStatus === 'signed-out' && (
            <button type="button" className="btn btn-primary btn-sm" onClick={onSignIn}>
              {t.signInWithGoogle}
            </button>
          )}

          {(cloudStatus === 'syncing' || cloudStatus === 'synced' || cloudStatus === 'error') && (
            <div className="account-cluster">
              <span
                className={`status-pill ${
                  cloudStatus === 'error'
                    ? 'status-pill--danger'
                    : cloudStatus === 'syncing'
                      ? 'status-pill--neutral'
                      : 'status-pill--success'
                }`}
                title={userEmail ?? undefined}
              >
                {cloudStatus === 'syncing' ? (
                  <LoaderCircle size={14} className="spin" aria-hidden="true" />
                ) : (
                  <Cloud size={14} aria-hidden="true" />
                )}
                <span className="status-pill-text">
                  {cloudStatus === 'syncing'
                    ? t.syncing
                    : cloudStatus === 'error'
                      ? t.syncError
                      : t.synced}
                </span>
              </span>
              {userPhotoUrl ? (
                <img
                  src={userPhotoUrl}
                  alt={userEmail ?? ''}
                  className="avatar"
                  referrerPolicy="no-referrer"
                />
              ) : null}
              <button
                type="button"
                className="icon-btn"
                onClick={onSignOut}
                title={t.signOut}
                aria-label={t.signOut}
              >
                <LogOut size={18} aria-hidden="true" />
              </button>
            </div>
          )}

          {cloudStatus === 'access-denied' && (
            <button
              type="button"
              className="status-pill status-pill--danger"
              onClick={onSignOut}
            >
              <ShieldAlert size={15} aria-hidden="true" />
              <span className="status-pill-text">{t.signOut}</span>
            </button>
          )}

          <button
            type="button"
            className="icon-btn"
            onClick={onOpenSettings}
            title={t.settings}
            aria-label={t.settings}
          >
            <Settings size={19} aria-hidden="true" />
          </button>

          <div className="lang-toggle" role="group" aria-label={t.languageToggleLabel}>
            <button
              type="button"
              className={`lang-btn ${lang === 'es' ? 'is-active' : ''}`}
              aria-pressed={lang === 'es'}
              onClick={() => onLanguageChange('es')}
            >
              ES
            </button>
            <button
              type="button"
              className={`lang-btn ${lang === 'en' ? 'is-active' : ''}`}
              aria-pressed={lang === 'en'}
              onClick={() => onLanguageChange('en')}
            >
              EN
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
