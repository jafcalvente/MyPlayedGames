import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { ImagePlus, Link as LinkIcon, LoaderCircle, Star, Trash2, X } from 'lucide-react';
import { getMonthOptions, type Translations } from '../i18n/translations';
import type { GameEntry, GameStatus, Language, Platform } from '../types/game';
import { useDialogLightDismiss } from '../utils/dialog';
import { compressCoverImage, isValidRemoteCoverUrl } from '../utils/image';

export interface GameFormData {
  title: string;
  platform: Platform;
  status: GameStatus;
  playedYear: number | null;
  playedMonth: number | null;
  rating: number | null;
  notes: string;
  coverUrl: string;
}

interface GameFormDialogProps {
  isOpen: boolean;
  editingGame: GameEntry | null;
  lang: Language;
  t: Translations;
  onClose: () => void;
  onSubmit: (data: GameFormData) => Promise<void>;
}

export function GameFormDialog({
  isOpen,
  editingGame,
  lang,
  t,
  onClose,
  onSubmit,
}: GameFormDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const coverUrlInputRef = useRef<HTMLInputElement | null>(null);
  const headingId = useId();
  const titleId = useId();
  const titleHintId = useId();
  const titleErrorId = useId();
  const coverUrlId = useId();
  const coverHintId = useId();
  const coverErrorId = useId();
  const yearId = useId();
  const monthId = useId();
  const statusId = useId();
  const notesId = useId();

  const [title, setTitle] = useState('');
  const [platform, setPlatform] = useState<Platform>('playstation');
  const [status, setStatus] = useState<GameStatus>('completed');
  const [playedYear, setPlayedYear] = useState<string>(String(new Date().getFullYear()));
  const [playedMonth, setPlayedMonth] = useState<string>('');
  const [rating, setRating] = useState<number | null>(null);
  const [notes, setNotes] = useState('');
  const [coverMode, setCoverMode] = useState<'url' | 'upload'>('url');
  const [coverUrl, setCoverUrl] = useState('');
  const [coverError, setCoverError] = useState('');
  const [titleTouched, setTitleTouched] = useState(false);
  const [coverUrlTouched, setCoverUrlTouched] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const months = getMonthOptions(lang);

  useDialogLightDismiss(dialogRef, isOpen);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (editingGame) {
        setTitle(editingGame.title);
        setPlatform(editingGame.platform);
        setStatus(editingGame.status);
        setPlayedYear(editingGame.playedYear ? String(editingGame.playedYear) : '');
        setPlayedMonth(editingGame.playedMonth ? String(editingGame.playedMonth) : '');
        setRating(editingGame.rating);
        setNotes(editingGame.notes);
        setCoverUrl(editingGame.coverUrl);
        setCoverMode(editingGame.coverUrl.startsWith('data:image/') ? 'upload' : 'url');
      } else {
        const now = new Date();
        setTitle('');
        setPlatform('playstation');
        setStatus('playing');
        setPlayedYear(String(now.getFullYear()));
        setPlayedMonth(String(now.getMonth() + 1));
        setRating(null);
        setNotes('');
        setCoverUrl('');
        setCoverMode('url');
      }
      setCoverError('');
      setTitleTouched(false);
      setCoverUrlTouched(false);
      setCompressing(false);
      setSubmitting(false);

      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen, editingGame]);

  const titleTrimmed = title.trim();
  const showTitleError = titleTouched && titleTrimmed.length === 0;
  const isRemoteUrlValid =
    coverMode !== 'url' || coverUrl.startsWith('data:image/') || isValidRemoteCoverUrl(coverUrl);
  const showCoverUrlError = coverMode === 'url' && coverUrlTouched && !isRemoteUrlValid;

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setCoverError('');
    setCompressing(true);
    try {
      const dataUrl = await compressCoverImage(file);
      setCoverUrl(dataUrl);
    } catch {
      setCoverError(t.formCoverError);
    } finally {
      setCompressing(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTitleTouched(true);
    setCoverUrlTouched(true);

    if (!titleTrimmed) {
      titleInputRef.current?.focus();
      return;
    }
    if (!isRemoteUrlValid) {
      coverUrlInputRef.current?.focus();
      return;
    }

    const parsedYear = playedYear.trim() ? Number.parseInt(playedYear, 10) : null;
    const validYear =
      parsedYear && Number.isInteger(parsedYear) && parsedYear >= 1970 && parsedYear <= 2100
        ? parsedYear
        : null;
    const parsedMonth = validYear && playedMonth ? Number.parseInt(playedMonth, 10) : null;

    setSubmitting(true);
    try {
      await onSubmit({
        title: titleTrimmed,
        platform,
        status,
        playedYear: validYear,
        playedMonth: parsedMonth && parsedMonth >= 1 && parsedMonth <= 12 ? parsedMonth : null,
        rating,
        notes: notes.trim(),
        coverUrl: coverUrl.trim(),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="modal-dialog modal-dialog--form"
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
          {editingGame ? t.editGame : t.addGame}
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

      <form onSubmit={handleSubmit} noValidate className="modal-form">
        <div className="field">
          <label htmlFor={titleId} className="field-label">
            {t.formTitleLabel}
          </label>
          <span id={titleHintId} className="field-hint">
            {t.formTitleHint}
          </span>
          <input
            ref={titleInputRef}
            id={titleId}
            type="text"
            required
            autoFocus
            className="input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={() => setTitleTouched(true)}
            placeholder={t.formTitlePlaceholder}
            aria-invalid={showTitleError ? 'true' : 'false'}
            aria-describedby={showTitleError ? `${titleHintId} ${titleErrorId}` : titleHintId}
          />
          {showTitleError && (
            <p id={titleErrorId} className="field-error" role="alert">
              <span role="img" aria-label={t.errorIconLabel}>
                ❌
              </span>{' '}
              {t.formTitleError}
            </p>
          )}
        </div>

        <div className="form-row-2">
          <fieldset className="field field-fieldset">
            <legend className="field-label">{t.formPlatformLabel}</legend>
            <div className="segmented-control">
              {(['playstation', 'switch'] as const).map((plat) => (
                <button
                  key={plat}
                  type="button"
                  className={`segment-btn segment-btn--${plat} ${platform === plat ? 'is-active' : ''}`}
                  aria-pressed={platform === plat}
                  onClick={() => setPlatform(plat)}
                >
                  {t.platforms[plat]}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="field">
            <label htmlFor={statusId} className="field-label">
              {t.formStatusLabel}
            </label>
            <select
              id={statusId}
              className="select select--full"
              value={status}
              onChange={(e) => setStatus(e.target.value as GameStatus)}
            >
              {(['playing', 'completed', 'paused', 'dropped'] as const).map((st) => (
                <option key={st} value={st}>
                  {t.statuses[st]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <fieldset className="field field-fieldset">
          <legend className="field-label">{t.formDateLabel}</legend>
          <div className="form-row-2">
            <div>
              <label htmlFor={yearId} className="field-sublabel">
                {t.formYearLabel}
              </label>
              <input
                id={yearId}
                type="number"
                min={1970}
                max={2100}
                inputMode="numeric"
                className="input"
                value={playedYear}
                onChange={(e) => setPlayedYear(e.target.value)}
                placeholder={t.formYearPlaceholder}
              />
            </div>
            <div>
              <label htmlFor={monthId} className="field-sublabel">
                {t.formMonthLabel}
              </label>
              <select
                id={monthId}
                className="select select--full"
                value={playedMonth}
                onChange={(e) => setPlayedMonth(e.target.value)}
                disabled={!playedYear.trim()}
              >
                <option value="">{t.formMonthNone}</option>
                {months.map((m) => (
                  <option key={m.value} value={String(m.value)}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </fieldset>

        <div className="field">
          <span className="field-label">{t.formRatingLabel}</span>
          <div className="rating-picker">
            <div className="rating-stars" role="group" aria-label={t.formRatingLabel}>
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  className={`star-btn ${rating !== null && value <= rating ? 'is-selected' : ''}`}
                  aria-label={t.ratingOutOfFive(value)}
                  aria-pressed={rating === value}
                  onClick={() => setRating(rating === value ? null : value)}
                >
                  <Star size={24} aria-hidden="true" />
                </button>
              ))}
            </div>
            {rating !== null && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setRating(null)}
              >
                {t.formRatingClear}
              </button>
            )}
          </div>
        </div>

        <div className="field">
          <span className="field-label">{t.formCoverLabel}</span>
          <div className="segmented-control segmented-control--tabs">
            <button
              type="button"
              className={`segment-btn ${coverMode === 'url' ? 'is-active' : ''}`}
              aria-pressed={coverMode === 'url'}
              onClick={() => {
                setCoverMode('url');
                setCoverError('');
              }}
            >
              <LinkIcon size={15} aria-hidden="true" />
              <span>{t.formCoverUrlTab}</span>
            </button>
            <button
              type="button"
              className={`segment-btn ${coverMode === 'upload' ? 'is-active' : ''}`}
              aria-pressed={coverMode === 'upload'}
              onClick={() => {
                setCoverMode('upload');
                setCoverError('');
              }}
            >
              <ImagePlus size={15} aria-hidden="true" />
              <span>{t.formCoverUploadTab}</span>
            </button>
          </div>

          {coverMode === 'url' ? (
            <div className="cover-input-group">
              <span id={coverHintId} className="field-hint">
                {t.formCoverUrlHint}
              </span>
              <input
                ref={coverUrlInputRef}
                id={coverUrlId}
                type="url"
                className="input"
                value={coverUrl.startsWith('data:image/') ? '' : coverUrl}
                onChange={(e) => setCoverUrl(e.target.value)}
                onBlur={() => setCoverUrlTouched(true)}
                placeholder={t.formCoverUrlPlaceholder}
                aria-invalid={showCoverUrlError ? 'true' : 'false'}
                aria-describedby={
                  showCoverUrlError ? `${coverHintId} ${coverErrorId}` : coverHintId
                }
              />
              {showCoverUrlError && (
                <p id={coverErrorId} className="field-error" role="alert">
                  <span role="img" aria-label={t.errorIconLabel}>
                    ❌
                  </span>{' '}
                  {t.formCoverUrlError}
                </p>
              )}
            </div>
          ) : (
            <div className="cover-input-group">
              <span className="field-hint">{t.formCoverUploadHint}</span>
              <label className="btn btn-secondary file-btn">
                {compressing ? (
                  <>
                    <LoaderCircle size={16} className="spin" aria-hidden="true" />
                    <span>{t.formCoverCompressing}</span>
                  </>
                ) : (
                  <>
                    <ImagePlus size={16} aria-hidden="true" />
                    <span>{t.formCoverUploadButton}</span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  className="visually-hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    void handleFileChange(file);
                    e.target.value = '';
                  }}
                />
              </label>
              {coverError && (
                <p className="field-error" role="alert">
                  <span role="img" aria-label={t.errorIconLabel}>
                    ❌
                  </span>{' '}
                  {coverError}
                </p>
              )}
            </div>
          )}

          {coverUrl && isRemoteUrlValid && (
            <div className="cover-preview-row">
              <img src={coverUrl} alt={t.formCoverPreviewAlt} className="cover-preview-img" />
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setCoverUrl('')}
              >
                <Trash2 size={15} aria-hidden="true" />
                <span>{t.formCoverRemove}</span>
              </button>
            </div>
          )}
        </div>

        <div className="field">
          <label htmlFor={notesId} className="field-label">
            {t.formNotesLabel}
          </label>
          <textarea
            id={notesId}
            className="textarea"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t.formNotesPlaceholder}
          />
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => dialogRef.current?.close()}
          >
            {t.cancel}
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting || compressing}
          >
            {submitting ? t.saving : t.save}
          </button>
        </div>
      </form>
    </dialog>
  );
}
