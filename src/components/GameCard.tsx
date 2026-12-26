import { useEffect, useState } from 'react';
import { Calendar, Pencil, Star, Trash2 } from 'lucide-react';
import type { Translations } from '../i18n/translations';
import type { GameEntry, Language } from '../types/game';
import { formatPlayedDate, getGameInitials } from '../utils/games';
import { isSafeCoverUrl } from '../utils/image';

interface GameCardProps {
  game: GameEntry;
  lang: Language;
  t: Translations;
  onEdit: (game: GameEntry) => void;
  onDelete: (game: GameEntry) => void;
}

export function GameCard({ game, lang, t, onEdit, onDelete }: GameCardProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [game.coverUrl]);

  const dateLabel = formatPlayedDate(game.playedYear, game.playedMonth, lang);
  const showCover = Boolean(game.coverUrl && isSafeCoverUrl(game.coverUrl) && !imgFailed);

  return (
    <article className={`game-card game-card--${game.platform}`}>
      <div className="game-cover" aria-hidden="true">
        {showCover ? (
          <img
            src={game.coverUrl}
            alt=""
            className="game-cover-img"
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <div className={`game-cover-fallback game-cover-fallback--${game.platform}`}>
            <span className="game-cover-initials">{getGameInitials(game.title)}</span>
          </div>
        )}
      </div>

      <div className="game-body">
        <div className="game-header">
          <h2 className="game-title">{game.title}</h2>
          <div className="game-card-actions">
            <button
              type="button"
              className="icon-btn icon-btn--sm"
              onClick={() => onEdit(game)}
              aria-label={t.editAction(game.title)}
              title={t.editGame}
            >
              <Pencil size={15} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="icon-btn icon-btn--sm icon-btn--danger"
              onClick={() => onDelete(game)}
              aria-label={t.deleteAction(game.title)}
              title={t.deleteGame}
            >
              <Trash2 size={15} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="game-badges">
          <span className={`badge badge-platform--${game.platform}`}>
            {t.platforms[game.platform]}
          </span>
          <span className={`badge badge-status--${game.status}`}>
            {t.statuses[game.status]}
          </span>
        </div>

        <div className="game-meta">
          <span className="meta-item">
            <Calendar size={14} aria-hidden="true" />
            <span>{dateLabel || t.noDateLabel}</span>
          </span>

          {game.rating ? (
            <span
              className="meta-item star-display"
              aria-label={t.ratingOutOfFive(game.rating)}
            >
              {Array.from({ length: 5 }, (_, idx) => (
                <Star
                  key={idx}
                  size={14}
                  className={idx < game.rating! ? 'star-filled' : 'star-empty'}
                  aria-hidden="true"
                />
              ))}
            </span>
          ) : null}
        </div>

        {game.notes ? <p className="game-notes">{game.notes}</p> : null}
      </div>
    </article>
  );
}
