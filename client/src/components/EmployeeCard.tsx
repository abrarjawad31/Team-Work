import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Play,
  Trash2,
} from 'lucide-react';
import type { EmployeeGroup, TaskStatus } from '../types';
import { formatRelativeTime, formatShortDate } from '../utils/time';

interface EmployeeCardProps {
  employee: EmployeeGroup;
  onStatusChange: (taskId: number, status: TaskStatus) => Promise<void>;
  onDeleteTask: (taskId: number) => Promise<void>;
}

export function EmployeeCard({
  employee,
  onStatusChange,
  onDeleteTask,
}: EmployeeCardProps) {
  const [isPastExpanded, setIsPastExpanded] = useState(false);
  const [pendingTaskId, setPendingTaskId] = useState<number | null>(null);

  const isIdle = employee.active_tasks.length === 0;

  async function handleStatusUpdate(taskId: number, nextStatus: TaskStatus) {
    setPendingTaskId(taskId);
    try {
      await onStatusChange(taskId, nextStatus);
    } finally {
      setPendingTaskId(null);
    }
  }

  async function handleDelete(taskId: number) {
    setPendingTaskId(taskId);
    try {
      await onDeleteTask(taskId);
    } finally {
      setPendingTaskId(null);
    }
  }

  return (
    <article className="flex flex-col justify-between rounded-xl border border-slate-200/90 bg-white shadow-xs transition hover:border-slate-300">
      <div className="p-5">
        {/* Card Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-slate-900">
              {employee.employee_name}
            </h2>
            {employee.department && (
              <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                {employee.department}
              </span>
            )}
          </div>

          {isIdle && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
              <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
              Idle
            </span>
          )}
        </div>

        {/* Current Work Section */}
        <div className="mt-4">
          {isIdle ? (
            <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-3.5 py-4 text-sm text-slate-500">
              No active task right now.
            </div>
          ) : (
            <ul className="space-y-3">
              {employee.active_tasks.map((task) => {
                const isStuck = task.status === 'stuck';
                const isBusy = pendingTaskId === task.id;

                return (
                  <li
                    key={task.id}
                    className={`group rounded-lg border p-3.5 transition ${
                      isStuck
                        ? 'border-red-200/80 bg-red-50/35'
                        : 'border-slate-200/80 bg-slate-50/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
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

                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                          <Clock className="h-3 w-3" />
                          {formatRelativeTime(task.updated_at)}
                        </span>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDelete(task.id)}
                          title="Delete entry"
                          aria-label={`Delete task ${task.task_title}`}
                          className="rounded p-1 text-slate-300 opacity-0 transition group-hover:opacity-100 hover:bg-slate-200/70 hover:text-red-600 focus:opacity-100 disabled:opacity-40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="mt-2 text-sm leading-relaxed font-medium text-slate-800">
                      {task.task_title}
                    </p>

                    {/* Quick inline actions */}
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusUpdate(task.id, 'done')}
                        className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 transition hover:border-emerald-300 hover:bg-emerald-100 disabled:opacity-50"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Mark Done
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handleStatusUpdate(
                            task.id,
                            isStuck ? 'in_progress' : 'stuck'
                          )
                        }
                        className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition disabled:opacity-50 ${
                          isStuck
                            ? 'border-blue-200 bg-white text-blue-700 hover:bg-blue-50'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700'
                        }`}
                      >
                        {isStuck ? (
                          <>
                            <Play className="h-3 w-3" />
                            Back to In Progress
                          </>
                        ) : (
                          <>
                            <AlertTriangle className="h-3 w-3" />
                            Flag Stuck
                          </>
                        )}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* Expandable Past Work Accordion */}
      <div className="border-t border-slate-100 px-5 py-2.5">
        <button
          type="button"
          onClick={() => setIsPastExpanded((prev) => !prev)}
          aria-expanded={isPastExpanded}
          className="flex w-full items-center justify-between py-1 text-xs font-medium text-slate-500 transition hover:text-slate-800"
        >
          <span>View Past Work ({employee.completed_tasks.length})</span>
          <ChevronDown
            className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
              isPastExpanded ? 'rotate-180' : ''
            }`}
          />
        </button>

        {isPastExpanded && (
          <div className="mt-2 border-t border-slate-100 pt-2.5 pb-1">
            {employee.completed_tasks.length === 0 ? (
              <p className="py-1 text-xs text-slate-400">
                No completed tasks recorded yet.
              </p>
            ) : (
              <ul className="space-y-2">
                {employee.completed_tasks.map((task) => {
                  const isBusy = pendingTaskId === task.id;
                  return (
                    <li
                      key={task.id}
                      className="group flex items-start justify-between gap-3 text-xs"
                    >
                      <div className="flex min-w-0 items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                        <span className="text-slate-600">{task.task_title}</span>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <span className="text-slate-400 tabular-nums">
                          {formatShortDate(task.completed_at || task.updated_at)}
                        </span>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDelete(task.id)}
                          title="Delete entry"
                          aria-label={`Delete completed task ${task.task_title}`}
                          className="rounded p-0.5 text-slate-300 opacity-0 transition group-hover:opacity-100 hover:text-red-600 focus:opacity-100 disabled:opacity-40"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
