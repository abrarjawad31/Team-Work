import {
  ClipboardCheck,
  FolderKanban,
  LogOut,
  Plus,
  Search,
  Users,
  X,
} from 'lucide-react';
import type {
  EmployeeFilterStatus,
  Profile,
  ProjectFilterStatus,
  ViewTab,
} from '../types';

interface TopBarProps {
  currentUser: Profile | null;
  onSignOut: () => void;
  activeTab: ViewTab;
  onTabChange: (tab: ViewTab) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  employeeFilter: EmployeeFilterStatus;
  onEmployeeFilterChange: (filter: EmployeeFilterStatus) => void;
  employeeCounts: Record<EmployeeFilterStatus, number>;
  projectFilter: ProjectFilterStatus;
  onProjectFilterChange: (filter: ProjectFilterStatus) => void;
  projectCounts: Record<ProjectFilterStatus, number>;
  onOpenNewTaskModal: () => void;
}

const EMPLOYEE_FILTERS: { key: EmployeeFilterStatus; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'stuck', label: 'Stuck' },
  { key: 'idle', label: 'Idle' },
];

const PROJECT_FILTERS: { key: ProjectFilterStatus; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'stuck', label: 'Stuck' },
  { key: 'done', label: 'Done' },
];

export function TopBar({
  currentUser,
  onSignOut,
  activeTab,
  onTabChange,
  searchQuery,
  onSearchChange,
  employeeFilter,
  onEmployeeFilterChange,
  employeeCounts,
  projectFilter,
  onProjectFilterChange,
  projectCounts,
  onOpenNewTaskModal,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto max-w-6xl px-4 py-3 sm:px-6">
        {/* Top Row: Title + View Tabs + Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
                <ClipboardCheck className="h-4 w-4" />
              </div>
              <h1 className="text-lg font-semibold tracking-tight text-slate-900">
                Team Work Review
              </h1>
            </div>

            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
              <button
                type="button"
                onClick={() => onTabChange('employees')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition ${
                  activeTab === 'employees'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                Employees
              </button>
              <button
                type="button"
                onClick={() => onTabChange('projects')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition ${
                  activeTab === 'projects'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FolderKanban className="h-3.5 w-3.5" />
                Projects / Tasks
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenNewTaskModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white shadow-xs transition hover:bg-slate-800 sm:text-sm"
            >
              <Plus className="h-4 w-4" />
              New Task
            </button>

            {currentUser && (
              <div className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 sm:flex">
                <span className="text-xs font-medium text-slate-700">
                  {currentUser.full_name}
                </span>
                <button
                  type="button"
                  onClick={onSignOut}
                  title="Sign out"
                  aria-label="Sign out"
                  className="rounded p-0.5 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onSignOut}
              title="Sign out"
              aria-label="Sign out"
              className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 sm:hidden"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Second Row: Search + Filter Pills */}
        <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={
                activeTab === 'employees'
                  ? 'Search employee, department, or task...'
                  : 'Search project, subtask, or assignee...'
              }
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
            {activeTab === 'employees'
              ? EMPLOYEE_FILTERS.map(({ key, label }) => {
                  const isActive = employeeFilter === key;
                  let activeClass = 'bg-slate-900 text-white border-slate-900';
                  if (isActive && key === 'in_progress') {
                    activeClass = 'bg-blue-600 text-white border-blue-600';
                  } else if (isActive && key === 'stuck') {
                    activeClass = 'bg-red-600 text-white border-red-600';
                  } else if (isActive && key === 'idle') {
                    activeClass = 'bg-slate-700 text-white border-slate-700';
                  }

                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => onEmployeeFilterChange(key)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                        isActive
                          ? activeClass
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <span>{label}</span>
                      <span
                        className={`rounded-full px-1.5 text-[11px] tabular-nums ${
                          isActive
                            ? 'bg-white/20 text-white'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {employeeCounts[key]}
                      </span>
                    </button>
                  );
                })
              : PROJECT_FILTERS.map(({ key, label }) => {
                  const isActive = projectFilter === key;
                  let activeClass = 'bg-slate-900 text-white border-slate-900';
                  if (isActive && key === 'in_progress') {
                    activeClass = 'bg-blue-600 text-white border-blue-600';
                  } else if (isActive && key === 'stuck') {
                    activeClass = 'bg-red-600 text-white border-red-600';
                  } else if (isActive && key === 'done') {
                    activeClass = 'bg-emerald-600 text-white border-emerald-600';
                  }

                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => onProjectFilterChange(key)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                        isActive
                          ? activeClass
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <span>{label}</span>
                      <span
                        className={`rounded-full px-1.5 text-[11px] tabular-nums ${
                          isActive
                            ? 'bg-white/20 text-white'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {projectCounts[key]}
                      </span>
                    </button>
                  );
                })}
          </nav>
        </div>
      </div>
    </header>
  );
}
