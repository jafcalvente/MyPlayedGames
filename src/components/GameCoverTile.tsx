import { useEffect, useState } from 'react';
import type { Translations } from '../i18n/translations';
import type { GameEntry } from '../types/game';
import { isSafeCoverUrl } from '../utils/image';

interface GameCoverTileProps {
  game: GameEntry;
  t: Translations;
  onSelect: (game: GameEntry) => void;
}

export function GameCoverTile({ game, t, onSelect }: GameCoverTileProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [game.coverUrl]);

  const showCover = Boolean(game.coverUrl && isSafeCoverUrl(game.coverUrl) && !imgFailed);

  return (
    <article className={`cover-tile cover-tile--${game.platform}`}>
      <button
        type="button"
        className="cover-tile-btn"
        onClick={() => onSelect(game)}
        aria-label={t.editAction(game.title)}
        title={game.title}
      >
        {showCover ? (
          <img
            src={game.coverUrl}
            alt={game.title}
            className="cover-tile-img"
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <div className={`cover-tile-placeholder cover-tile-placeholder--${game.platform}`}>
            <span className="cover-tile-platform">{t.platforms[game.platform]}</span>
            <span className="cover-tile-placeholder-title">{game.title}</span>
          </div>
        )}
      </button>
    </article>
  );
}
