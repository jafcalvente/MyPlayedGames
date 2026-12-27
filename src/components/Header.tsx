import { useId, useRef } from 'react';
import {
  Cloud,
  CloudOff,
  Gamepad2,
  LoaderCircle,
  LogIn,
  LogOut,
  Settings,
  ShieldAlert,
  User,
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
  const popoverId = useId();
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const closePopover = () => {
    const el = popoverRef.current as (HTMLDivElement & { hidePopover?: () => void }) | null;
    el?.hidePopover?.();
  };

  const isSignedIn =
    cloudStatus === 'syncing' ||
    cloudStatus === 'synced' ||
    cloudStatus === 'error' ||
    cloudStatus === 'access-denied';

  const statusDotVariant =
    cloudStatus === 'synced'
      ? 'success'
      : cloudStatus === 'syncing' || cloudStatus === 'initializing'
        ? 'accent'
        : cloudStatus === 'error' || cloudStatus === 'access-denied'
          ? 'danger'
          : 'neutral';

  const statusLabel =
    cloudStatus === 'synced'
      ? t.synced
      : cloudStatus === 'syncing'
        ? t.syncing
        : cloudStatus === 'initializing'
          ? t.connecting
          : cloudStatus === 'error'
            ? t.syncError
            : cloudStatus === 'access-denied'
              ? t.accessDeniedTitle
              : cloudStatus === 'unconfigured'
                ? t.localMode
                : t.signInWithGoogle;

  const statusPillClass =
    cloudStatus === 'synced'
      ? 'status-pill--success'
      : cloudStatus === 'error' || cloudStatus === 'access-denied'
        ? 'status-pill--danger'
        : cloudStatus === 'unconfigured'
          ? 'status-pill--local'
          : 'status-pill--neutral';

  return (
    <header className="app-header">
      <div className="container header-inner">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <Gamepad2 size={22} />
          </span>
          <div className="brand-text">
            <span className="brand-title">
              My<span className="brand-dot">·</span>Played<span className="brand-dot">·</span>Games
            </span>
            <span className="brand-tagline">{t.appTagline}</span>
          </div>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="avatar-trigger"
            popoverTarget={popoverId}
            aria-label={t.accountMenuLabel}
            title={userEmail ?? t.accountMenuLabel}
          >
            {userPhotoUrl ? (
              <img
                src={userPhotoUrl}
                alt=""
                className="avatar-trigger-img"
                referrerPolicy="no-referrer"
              />
            ) : (
              <User size={19} aria-hidden="true" />
            )}
            <span
              className={`avatar-status-dot avatar-status-dot--${statusDotVariant}`}
              aria-hidden="true"
            />
          </button>

          <div
            ref={popoverRef}
            id={popoverId}
            {...({ popover: 'auto' } as Record<string, string>)}
            className="account-popover"
            aria-label={t.accountMenuLabel}
          >
            <div className="popover-account-header">
              {userEmail && <span className="popover-email">{userEmail}</span>}
              <span className={`status-pill ${statusPillClass}`}>
                {cloudStatus === 'syncing' || cloudStatus === 'initializing' ? (
                  <LoaderCircle size={13} className="spin" aria-hidden="true" />
                ) : cloudStatus === 'unconfigured' ? (
                  <CloudOff size={13} aria-hidden="true" />
                ) : cloudStatus === 'access-denied' ? (
                  <ShieldAlert size={13} aria-hidden="true" />
                ) : (
                  <Cloud size={13} aria-hidden="true" />
                )}
                <span>{statusLabel}</span>
              </span>
            </div>

            <div className="popover-divider" role="separator" />

            <div className="popover-actions">
              {cloudStatus === 'signed-out' && (
                <button
                  type="button"
                  className="popover-item popover-item--primary"
                  onClick={() => {
                    closePopover();
                    onSignIn();
                  }}
                >
                  <LogIn size={16} aria-hidden="true" />
                  <span>{t.signInWithGoogle}</span>
                </button>
              )}

              <button
                type="button"
                className="popover-item"
                onClick={() => {
                  closePopover();
                  onOpenSettings();
                }}
              >
                <Settings size={16} aria-hidden="true" />
                <span>{t.settings}</span>
              </button>

              {isSignedIn && (
                <button
                  type="button"
                  className="popover-item popover-item--danger"
                  onClick={() => {
                    closePopover();
                    onSignOut();
                  }}
                >
                  <LogOut size={16} aria-hidden="true" />
                  <span>{t.signOut}</span>
                </button>
              )}
            </div>

            <div className="popover-divider" role="separator" />

            <div className="popover-lang-row">
              <span className="popover-lang-label">{t.languageToggleLabel}</span>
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
        </div>
      </div>
    </header>
  );
}
