import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  Gamepad2,
  ImagePlus,
  Link as LinkIcon,
  LoaderCircle,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { getMonthOptions, type Translations } from '../i18n/translations';
import { searchGamesWikipedia, type GameSuggestion } from '../services/gameSearch';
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
  onDeleteRequest?: (game: GameEntry) => void;
}

export function GameFormDialog({
  isOpen,
  editingGame,
  lang,
  t,
  onClose,
  onSubmit,
  onDeleteRequest,
}: GameFormDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const coverUrlInputRef = useRef<HTMLInputElement | null>(null);
  const skipNextSearchRef = useRef(true);
  const coverSearchControllerRef = useRef<AbortController | null>(null);

  const headingId = useId();
  const titleId = useId();
  const titleHintId = useId();
  const titleErrorId = useId();
  const listboxId = useId();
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

  // Wikipedia autocomplete state
  const [suggestions, setSuggestions] = useState<GameSuggestion[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  // On-demand cover finder state
  const [findingCovers, setFindingCovers] = useState(false);
  const [coverCandidates, setCoverCandidates] = useState<GameSuggestion[]>([]);
  const [coverLookupEmpty, setCoverLookupEmpty] = useState(false);

  const months = getMonthOptions(lang);

  useDialogLightDismiss(dialogRef, isOpen);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      skipNextSearchRef.current = true;
      if (editingGame) {
        setTitle(editingGame.title);
        setPlatform(editingGame.platform);
        setStatus(editingGame.status === 'paused' ? 'playing' : editingGame.status);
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
      setSuggestions([]);
      setIsSearching(false);
      setDropdownOpen(false);
      setActiveIndex(-1);
      setFindingCovers(false);
      setCoverCandidates([]);
      setCoverLookupEmpty(false);

      if (!dialog.open) {
        dialog.showModal();
      }
    } else {
      coverSearchControllerRef.current?.abort();
      coverSearchControllerRef.current = null;
      if (dialog.open) {
        dialog.close();
      }
    }
  }, [isOpen, editingGame]);

  // Debounced Wikipedia title autocomplete
  useEffect(() => {
    if (!isOpen) return;

    if (skipNextSearchRef.current) {
      skipNextSearchRef.current = false;
      return;
    }

    const trimmed = title.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setIsSearching(false);
      setDropdownOpen(false);
      setActiveIndex(-1);
      return;
    }

    const controller = new AbortController();
    setIsSearching(true);

    const timer = window.setTimeout(() => {
      void searchGamesWikipedia(trimmed, controller.signal)
        .then((results) => {
          if (controller.signal.aborted) return;
          setSuggestions(results);
          setActiveIndex(-1);
          setDropdownOpen(results.length > 0);
        })
        .catch(() => {
          if (controller.signal.aborted) return;
          setSuggestions([]);
          setDropdownOpen(false);
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setIsSearching(false);
          }
        });
    }, 320);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [title, isOpen]);

  const titleTrimmed = title.trim();
  const showTitleError = titleTouched && titleTrimmed.length === 0;
  const isRemoteUrlValid =
    coverMode !== 'url' || coverUrl.startsWith('data:image/') || isValidRemoteCoverUrl(coverUrl);
  const showCoverUrlError = coverMode === 'url' && coverUrlTouched && !isRemoteUrlValid;
  const showDropdown = dropdownOpen && suggestions.length > 0;
  const activeOptionId =
    showDropdown && activeIndex >= 0 && activeIndex < suggestions.length
      ? `${listboxId}-option-${suggestions[activeIndex].id}`
      : undefined;

  const applySuggestion = (item: GameSuggestion) => {
    skipNextSearchRef.current = true;
    setTitle(item.title);
    setSuggestions([]);
    setDropdownOpen(false);
    setActiveIndex(-1);
    setCoverLookupEmpty(false);
    setCoverCandidates([]);

    if (item.coverUrl) {
      setCoverUrl(item.coverUrl);
      setCoverMode('url');
      setCoverError('');
      setCoverUrlTouched(false);
    }
  };

  const handleTitleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!showDropdown) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && activeIndex >= 0 && activeIndex < suggestions.length) {
      e.preventDefault();
      applySuggestion(suggestions[activeIndex]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      setDropdownOpen(false);
      setActiveIndex(-1);
    }
  };

  const handleFindCovers = async () => {
    const query = title.trim();
    if (query.length < 2) return;

    coverSearchControllerRef.current?.abort();
    const controller = new AbortController();
    coverSearchControllerRef.current = controller;

    setFindingCovers(true);
    setCoverLookupEmpty(false);
    setCoverError('');

    try {
      const results = await searchGamesWikipedia(query, controller.signal);
      if (controller.signal.aborted) return;
      const withCovers = results.filter((r) => Boolean(r.coverUrl)).slice(0, 4);
      setCoverCandidates(withCovers);
      if (withCovers.length === 0) {
        setCoverLookupEmpty(true);
      }
    } catch {
      if (!controller.signal.aborted) {
        setCoverCandidates([]);
        setCoverLookupEmpty(true);
      }
    } finally {
      if (!controller.signal.aborted) {
        setFindingCovers(false);
      }
    }
  };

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
        <div className="field title-combobox">
          <label htmlFor={titleId} className="field-label">
            {t.formTitleLabel}
          </label>
          <span id={titleHintId} className="field-hint">
            {t.formTitleHint}
          </span>
          <div className="title-input-wrap">
            <input
              ref={titleInputRef}
              id={titleId}
              type="text"
              required
              autoFocus
              autoComplete="off"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={showDropdown}
              aria-controls={listboxId}
              aria-activedescendant={activeOptionId}
              className="input title-input"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setCoverLookupEmpty(false);
              }}
              onFocus={() => {
                if (suggestions.length > 0) setDropdownOpen(true);
              }}
              onBlur={() => {
                setTitleTouched(true);
                setDropdownOpen(false);
                setActiveIndex(-1);
              }}
              onKeyDown={handleTitleKeyDown}
              placeholder={t.formTitlePlaceholder}
              aria-invalid={showTitleError ? 'true' : 'false'}
              aria-describedby={showTitleError ? `${titleHintId} ${titleErrorId}` : titleHintId}
            />
            {isSearching && (
              <span className="input-spinner" aria-label={t.searchingGames}>
                <LoaderCircle size={16} className="spin" aria-hidden="true" />
              </span>
            )}
          </div>

          {showDropdown && (
            <div className="suggestions-panel">
              <ul
                id={listboxId}
                role="listbox"
                aria-label={t.suggestionsLabel}
                className="suggestions-dropdown"
              >
                {suggestions.map((item, idx) => (
                  <li
                    key={item.id}
                    id={`${listboxId}-option-${item.id}`}
                    role="option"
                    aria-selected={idx === activeIndex}
                    className={`suggestion-item ${idx === activeIndex ? 'is-active' : ''}`}
                    onMouseDown={(e) => e.preventDefault()}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => applySuggestion(item)}
                  >
                    <div className="suggestion-thumb" aria-hidden="true">
                      {item.coverUrl ? (
                        <img
                          src={item.coverUrl}
                          alt=""
                          loading="lazy"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <Gamepad2 size={16} />
                      )}
                    </div>
                    <div className="suggestion-copy">
                      <span className="suggestion-title">{item.title}</span>
                      {item.description && (
                        <span className="suggestion-desc">{item.description}</span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
              <div className="suggestions-footer">{t.suggestionsAttribution}</div>
            </div>
          )}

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
              {(['playing', 'completed', 'dropped'] as const).map((st) => (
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

          <div className="cover-finder-row">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={titleTrimmed.length < 2 || findingCovers}
              onClick={() => void handleFindCovers()}
            >
              {findingCovers ? (
                <>
                  <LoaderCircle size={15} className="spin" aria-hidden="true" />
                  <span>{t.findingCovers}</span>
                </>
              ) : (
                <>
                  <Sparkles size={15} aria-hidden="true" />
                  <span>{t.findCoverButton}</span>
                </>
              )}
            </button>
            <span className="field-hint">{t.suggestionsAttribution}</span>
          </div>

          {coverLookupEmpty && <p className="field-hint cover-lookup-empty">{t.noCoversFound}</p>}

          {coverCandidates.length > 0 && (
            <div className="cover-candidates-wrap">
              <span className="field-hint">{t.coverPickerHint}</span>
              <div className="cover-candidates">
                {coverCandidates.map((cand) => (
                  <button
                    key={cand.id}
                    type="button"
                    className={`cover-candidate-btn ${coverUrl === cand.coverUrl ? 'is-selected' : ''}`}
                    aria-pressed={coverUrl === cand.coverUrl}
                    aria-label={cand.title}
                    title={cand.title}
                    onClick={() => {
                      setCoverUrl(cand.coverUrl);
                      setCoverMode('url');
                      setCoverError('');
                      setCoverUrlTouched(false);
                    }}
                  >
                    <img
                      src={cand.coverUrl}
                      alt={cand.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}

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
              <img
                src={coverUrl}
                alt={t.formCoverPreviewAlt}
                className="cover-preview-img"
                referrerPolicy="no-referrer"
              />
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
          {editingGame && onDeleteRequest && (
            <button
              type="button"
              className="btn btn-ghost btn-danger-ghost modal-delete-btn"
              onClick={() => onDeleteRequest(editingGame)}
            >
              <Trash2 size={15} aria-hidden="true" />
              <span>{t.deleteGame}</span>
            </button>
          )}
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
