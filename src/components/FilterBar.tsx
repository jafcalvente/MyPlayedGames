import { LayoutGrid, LayoutList, Plus, Search, X } from 'lucide-react';
import type { Translations } from '../i18n/translations';
import type { FilterState, GameStatus, Platform, SortOption, ViewMode } from '../types/game';

interface FilterBarProps {
  t: Translations;
  filter: FilterState;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  shownCount: number;
  totalCount: number;
  onChange: (next: Partial<FilterState>) => void;
  onClear: () => void;
  onAddGame: () => void;
}

export function FilterBar({
  t,
  filter,
  viewMode,
  onViewModeChange,
  shownCount,
  totalCount,
  onChange,
  onClear,
  onAddGame,
}: FilterBarProps) {
  const hasActiveFilters =
    filter.query.trim() !== '' || filter.platform !== 'all' || filter.status !== 'all';

  return (
    <section className="filter-bar">
      <div className="filter-row-top">
        <div className="search-field">
          <Search size={17} className="search-icon" aria-hidden="true" />
          <input
            type="search"
            className="input search-input"
            value={filter.query}
            onChange={(e) => onChange({ query: e.target.value })}
            placeholder={t.searchPlaceholder}
            aria-label={t.searchLabel}
          />
          {filter.query && (
            <button
              type="button"
              className="search-clear"
              onClick={() => onChange({ query: '' })}
              aria-label={t.clear}
            >
              <X size={15} aria-hidden="true" />
            </button>
          )}
        </div>

        <button
          type="button"
          className="btn btn-primary btn-icon-only desktop-add-btn"
          onClick={onAddGame}
          aria-label={t.addGame}
          title={t.addGame}
        >
          <Plus size={20} aria-hidden="true" />
        </button>
      </div>

      <div className="filter-row-bottom">
        <div className="platform-pills" role="group" aria-label={t.formPlatformLabel}>
          {(['all', 'playstation', 'switch'] as const).map((plat) => (
            <button
              key={plat}
              type="button"
              className={`pill-btn ${plat !== 'all' ? `pill-btn--${plat}` : ''} ${
                filter.platform === plat ? 'is-active' : ''
              }`}
              aria-pressed={filter.platform === plat}
              onClick={() => onChange({ platform: plat as 'all' | Platform })}
            >
              {plat === 'all' ? t.filterPlatformAll : t.platforms[plat]}
            </button>
          ))}
        </div>

        <div className="filter-selects">
          <select
            className="select"
            aria-label={t.filterStatusLabel}
            value={filter.status}
            onChange={(e) => onChange({ status: e.target.value as 'all' | GameStatus })}
          >
            <option value="all">{t.filterStatusAll}</option>
            {(['playing', 'completed', 'dropped'] as const).map((st) => (
              <option key={st} value={st}>
                {t.statuses[st]}
              </option>
            ))}
          </select>

          <select
            className="select"
            aria-label={t.sortLabel}
            value={filter.sort}
            onChange={(e) => onChange({ sort: e.target.value as SortOption })}
          >
            {(['playedDateDesc', 'updatedAtDesc', 'ratingDesc', 'titleAsc'] as const).map(
              (sortKey) => (
                <option key={sortKey} value={sortKey}>
                  {t.sortOptions[sortKey]}
                </option>
              ),
            )}
          </select>

          <div className="view-toggle" role="group" aria-label={t.viewModeLabel}>
            <button
              type="button"
              className={`view-toggle-btn ${viewMode === 'cards' ? 'is-active' : ''}`}
              aria-pressed={viewMode === 'cards'}
              aria-label={t.viewModeCards}
              title={t.viewModeCards}
              onClick={() => onViewModeChange('cards')}
            >
              <LayoutList size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className={`view-toggle-btn ${viewMode === 'covers' ? 'is-active' : ''}`}
              aria-pressed={viewMode === 'covers'}
              aria-label={t.viewModeCovers}
              title={t.viewModeCovers}
              onClick={() => onViewModeChange('covers')}
            >
              <LayoutGrid size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {(totalCount > 0 || hasActiveFilters) && (
        <div className="results-row">
          {totalCount > 0 && (
            <div className="results-meta">{t.resultsCount(shownCount, totalCount)}</div>
          )}
          {hasActiveFilters && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={onClear}>
              {t.clearFilters}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
