import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  FolderKanban,
  Play,
} from 'lucide-react';
import type { EmployeeSummary, TaskStatus } from '../types';
import { formatRelativeTime, formatShortDate } from '../utils/time';

interface EmployeeCardProps {
  employee: EmployeeSummary;
  isCurrentUser: boolean;
  onSubtaskStatusChange: (subtaskId: string, status: TaskStatus) => Promise<void>;
  onOpenProject: () => void;
}

export function EmployeeCard({
  employee,
  isCurrentUser,
  onSubtaskStatusChange,
  onOpenProject,
}: EmployeeCardProps) {
  const [isActiveExpanded, setIsActiveExpanded] = useState(false);
  const [isPastExpanded, setIsPastExpanded] = useState(false);
  const [busySubtaskId, setBusySubtaskId] = useState<string | null>(null);

  const activeCount =
    employee.activeProjects.length + employee.activeSubtasks.length;
  const isIdle = activeCount === 0;
  const hasStuck =
    employee.activeProjects.some((p) => p.status === 'stuck') ||
    employee.activeSubtasks.some((s) => s.status === 'stuck');

  const pastCount =
    employee.completedProjects.length + employee.completedSubtasks.length;

  async function handleSubtaskAction(subtaskId: string, status: TaskStatus) {
    setBusySubtaskId(subtaskId);
    try {
      await onSubtaskStatusChange(subtaskId, status);
    } finally {
      setBusySubtaskId(null);
    }
  }

  return (
    <article className="flex flex-col justify-between rounded-xl border border-slate-200/90 bg-white shadow-xs transition hover:border-slate-300">
      <div className="p-5">
        {/* Card Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-slate-900">
              {employee.profile.full_name}
            </h2>
            {isCurrentUser && (
              <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700">
                You
              </span>
            )}
            {employee.profile.department && (
              <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                {employee.profile.department}
              </span>
            )}
          </div>

          {isIdle ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
              <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
              Idle
            </span>
          ) : hasStuck ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-700">
              <span className="h-1.5 w-1.5 rounded-full bg-red-600" />
              Stuck
            </span>
          ) : (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-700">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
              In Progress
            </span>
          )}
        </div>
      </div>

      {/* Expandable Active Task Accordion */}
      <div className="border-t border-slate-100 px-5 py-2.5">
        <button
          type="button"
          onClick={() => setIsActiveExpanded((prev) => !prev)}
          aria-expanded={isActiveExpanded}
          className="flex w-full items-center justify-between py-1 text-xs font-medium text-slate-600 transition hover:text-slate-900"
        >
          <span>View active task ({activeCount})</span>
          <ChevronDown
            className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
              isActiveExpanded ? 'rotate-180' : ''
            }`}
          />
        </button>

        {isActiveExpanded && (
          <div className="mt-2 space-y-3 border-t border-slate-100 pt-2.5 pb-1">
            {isIdle ? (
              <p className="py-1 text-xs text-slate-400">
                No active projects or subtasks right now.
              </p>
            ) : (
              <>
                {/* Appointed Active Projects */}
                {employee.activeProjects.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                      Appointed Projects ({employee.activeProjects.length})
                    </p>
                    <ul className="space-y-2">
                      {employee.activeProjects.map((project) => {
                        const isStuck = project.status === 'stuck';
                        return (
                          <li
                            key={project.id}
                            onClick={onOpenProject}
                            className={`cursor-pointer rounded-lg border p-3 transition hover:border-slate-300 ${
                              isStuck
                                ? 'border-red-200/80 bg-red-50/35'
                                : 'border-slate-200/80 bg-slate-50/50'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex min-w-0 items-center gap-2">
                                <FolderKanban className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                                <span className="truncate text-sm font-medium text-slate-800">
                                  {project.title}
                                </span>
                              </div>
                              <span
                                className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                                  isStuck
                                    ? 'bg-red-100 text-red-700'
                                    : 'bg-blue-100 text-blue-700'
                                }`}
                              >
                                {isStuck ? 'Stuck' : 'In Progress'}
                              </span>
                            </div>

                            <div className="mt-2 flex items-center gap-2.5">
                              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200/80">
                                <div
                                  className={`h-full rounded-full transition-all ${
                                    isStuck ? 'bg-red-500' : 'bg-blue-600'
                                  }`}
                                  style={{ width: `${project.progress}%` }}
                                />
                              </div>
                              <span className="text-xs font-medium text-slate-500 tabular-nums">
                                {project.progress}%
                              </span>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}

                {/* Active Subtasks */}
                {employee.activeSubtasks.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                      Active Subtasks ({employee.activeSubtasks.length})
                    </p>
                    <ul className="space-y-2">
                      {employee.activeSubtasks.map((sub) => {
                        const isStuck = sub.status === 'stuck';
                        const isBusy = busySubtaskId === sub.id;

                        return (
                          <li
                            key={sub.id}
                            className={`rounded-lg border p-3 ${
                              isStuck
                                ? 'border-red-200/80 bg-red-50/35'
                                : 'border-slate-200/80 bg-white'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                                  isStuck
                                    ? 'bg-red-100 text-red-700'
                                    : 'bg-blue-100 text-blue-700'
                                }`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${
                                    isStuck ? 'bg-red-600' : 'bg-blue-600'
                                  }`}
                                />
                                {isStuck ? 'Stuck' : 'In Progress'}
                              </span>
                              <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                                <Clock className="h-3 w-3" />
                                {formatRelativeTime(sub.updated_at)}
                              </span>
                            </div>

                            <p className="mt-1.5 text-sm font-medium text-slate-800">
                              {sub.title}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-400">
                              Project: {sub.project_title}
                            </p>

                            {isCurrentUser && (
                              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    handleSubtaskAction(sub.id, 'done')
                                  }
                                  className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50"
                                >
                                  <Check className="h-3 w-3" />
                                  Mark Done
                                </button>

                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    handleSubtaskAction(
                                      sub.id,
                                      isStuck ? 'in_progress' : 'stuck'
                                    )
                                  }
                                  className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium transition disabled:opacity-50 ${
                                    isStuck
                                      ? 'border-blue-200 bg-white text-blue-700 hover:bg-blue-50'
                                      : 'border-slate-200 bg-white text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700'
                                  }`}
                                >
                                  {isStuck ? (
                                    <>
                                      <Play className="h-3 w-3" />
                                      Resume
                                    </>
                                  ) : (
                                    <>
                                      <AlertTriangle className="h-3 w-3" />
                                      Flag Stuck
                                    </>
                                  )}
                                </button>
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Expandable Past Work Accordion */}
      <div className="border-t border-slate-100 px-5 py-2.5">
        <button
          type="button"
          onClick={() => setIsPastExpanded((prev) => !prev)}
          aria-expanded={isPastExpanded}
          className="flex w-full items-center justify-between py-1 text-xs font-medium text-slate-500 transition hover:text-slate-800"
        >
          <span>View Past Work ({pastCount})</span>
          <ChevronDown
            className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
              isPastExpanded ? 'rotate-180' : ''
            }`}
          />
        </button>

        {isPastExpanded && (
          <div className="mt-2 border-t border-slate-100 pt-2.5 pb-1">
            {pastCount === 0 ? (
              <p className="py-1 text-xs text-slate-400">
                No completed tasks or subtasks recorded yet.
              </p>
            ) : (
              <ul className="space-y-2">
                {employee.completedSubtasks.map((sub) => (
                  <li
                    key={`sub-${sub.id}`}
                    className="flex items-start justify-between gap-3 text-xs"
                  >
                    <div className="flex min-w-0 items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                      <div className="min-w-0">
                        <span className="text-slate-700">{sub.title}</span>
                        <span className="ml-1.5 text-slate-400">
                          ({sub.project_title})
                        </span>
                      </div>
                    </div>
                    <span className="shrink-0 text-slate-400 tabular-nums">
                      {formatShortDate(sub.completed_at || sub.updated_at)}
                    </span>
                  </li>
                ))}

                {employee.completedProjects.map((proj) => (
                  <li
                    key={`proj-${proj.id}`}
                    className="flex items-start justify-between gap-3 text-xs"
                  >
                    <div className="flex min-w-0 items-start gap-2">
                      <FolderKanban className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span className="font-medium text-slate-700">
                        Project: {proj.title}
                      </span>
                    </div>
                    <span className="shrink-0 text-slate-400 tabular-nums">
                      {formatShortDate(proj.completed_at || proj.updated_at)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
