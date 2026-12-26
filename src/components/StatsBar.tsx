import type { Translations } from '../i18n/translations';
import type { FilterState, GameStats } from '../types/game';

interface StatsBarProps {
  t: Translations;
  stats: GameStats;
  filter: FilterState;
  onSelectPlatform: (platform: 'all' | 'playstation' | 'switch') => void;
  onSelectCompleted: () => void;
}

export function StatsBar({
  t,
  stats,
  filter,
  onSelectPlatform,
  onSelectCompleted,
}: StatsBarProps) {
  const isTotalActive = filter.platform === 'all' && filter.status === 'all';
  const isPsActive = filter.platform === 'playstation';
  const isSwitchActive = filter.platform === 'switch';
  const isCompletedActive = filter.status === 'completed';

  return (
    <section className="stats-grid" aria-label={t.statsTotal}>
      <button
        type="button"
        className={`stat-card ${isTotalActive ? 'is-active' : ''}`}
        onClick={() => onSelectPlatform('all')}
        aria-pressed={isTotalActive}
      >
        <span className="stat-value">{stats.total}</span>
        <span className="stat-label">{t.statsTotal}</span>
      </button>

      <button
        type="button"
        className={`stat-card stat-card--ps ${isPsActive ? 'is-active' : ''}`}
        onClick={() => onSelectPlatform(isPsActive ? 'all' : 'playstation')}
        aria-pressed={isPsActive}
      >
        <span className="stat-value">{stats.playstation}</span>
        <span className="stat-label">{t.statsPlayStation}</span>
      </button>

      <button
        type="button"
        className={`stat-card stat-card--switch ${isSwitchActive ? 'is-active' : ''}`}
        onClick={() => onSelectPlatform(isSwitchActive ? 'all' : 'switch')}
        aria-pressed={isSwitchActive}
      >
        <span className="stat-value">{stats.switchCount}</span>
        <span className="stat-label">{t.statsSwitch}</span>
      </button>

      <button
        type="button"
        className={`stat-card stat-card--done ${isCompletedActive ? 'is-active' : ''}`}
        onClick={onSelectCompleted}
        aria-pressed={isCompletedActive}
      >
        <span className="stat-value">{stats.completed}</span>
        <span className="stat-label">{t.statsCompleted}</span>
      </button>
    </section>
  );
}
