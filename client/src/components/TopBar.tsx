import { Plus, Search, X, ClipboardCheck } from 'lucide-react';
import type { FilterStatus } from '../types';

interface FilterCounts {
  all: number;
  in_progress: number;
  stuck: number;
  idle: number;
}

interface TopBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  activeFilter: FilterStatus;
  onFilterChange: (filter: FilterStatus) => void;
  counts: FilterCounts;
  onOpenModal: () => void;
}

const FILTER_OPTIONS: { key: FilterStatus; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'stuck', label: 'Stuck' },
  { key: 'idle', label: 'Idle' },
];

export function TopBar({
  searchQuery,
  onSearchChange,
  activeFilter,
  onFilterChange,
  counts,
  onOpenModal,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto max-w-6xl px-4 py-3.5 sm:px-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Left: App Title */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
                <ClipboardCheck className="h-4 w-4" />
              </div>
              <h1 className="text-lg font-semibold tracking-tight text-slate-900">
                Team Work Review
              </h1>
            </div>

            {/* Mobile primary CTA */}
            <button
              type="button"
              onClick={onOpenModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-slate-800 active:scale-[0.99] lg:hidden"
            >
              <Plus className="h-4 w-4" />
              Update Work
            </button>
          </div>

          {/* Center: Search + Filter Pills */}
          <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center lg:max-w-2xl lg:justify-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search employee, department, or task..."
                aria-label="Search employees, departments, or tasks"
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-1.5 pr-8 pl-9 text-sm text-slate-900 placeholder-slate-400 transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/15 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-200/60 hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <nav
              aria-label="Status filters"
              className="flex flex-wrap items-center gap-1.5"
            >
              {FILTER_OPTIONS.map(({ key, label }) => {
                const isActive = activeFilter === key;
                const count = counts[key];

                let activeClasses =
                  'bg-slate-900 text-white border-slate-900';
                if (isActive && key === 'in_progress') {
                  activeClasses = 'bg-blue-600 text-white border-blue-600';
                } else if (isActive && key === 'stuck') {
                  activeClasses = 'bg-red-600 text-white border-red-600';
                } else if (isActive && key === 'idle') {
                  activeClasses = 'bg-slate-700 text-white border-slate-700';
                }

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onFilterChange(key)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                      isActive
                        ? activeClasses
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <span>{label}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.2 text-[11px] tabular-nums ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Desktop primary CTA */}
          <div className="hidden lg:block">
            <button
              type="button"
              onClick={onOpenModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-slate-800 active:scale-[0.99]"
            >
              <Plus className="h-4 w-4" />
              Update Work
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
