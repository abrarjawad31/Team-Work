import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, SearchX } from 'lucide-react';
import {
  createTask,
  deleteTask,
  fetchTasks,
  updateTaskStatus,
  type CreateTaskPayload,
} from './api';
import type { EmployeeGroup, FilterStatus, TaskStatus } from './types';
import { TopBar } from './components/TopBar';
import { EmployeeCard } from './components/EmployeeCard';
import { UpdateWorkModal } from './components/UpdateWorkModal';

export function App() {
  const [employees, setEmployees] = useState<EmployeeGroup[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterStatus>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const loadTasks = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await fetchTasks();
      setEmployees(data);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Unable to load tasks. Ensure XAMPP MySQL and the API server are running.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTasks();
  }, [loadTasks]);

  const counts = useMemo(() => {
    let inProgress = 0;
    let stuck = 0;
    let idle = 0;

    for (const emp of employees) {
      if (emp.active_tasks.length === 0) {
        idle += 1;
      } else {
        if (emp.active_tasks.some((t) => t.status === 'in_progress')) {
          inProgress += 1;
        }
        if (emp.active_tasks.some((t) => t.status === 'stuck')) {
          stuck += 1;
        }
      }
    }

    return {
      all: employees.length,
      in_progress: inProgress,
      stuck,
      idle,
    };
  }, [employees]);

  const filteredEmployees = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return employees.filter((emp) => {
      if (activeFilter === 'idle' && emp.active_tasks.length > 0) {
        return false;
      }
      if (
        activeFilter === 'in_progress' &&
        !emp.active_tasks.some((t) => t.status === 'in_progress')
      ) {
        return false;
      }
      if (
        activeFilter === 'stuck' &&
        !emp.active_tasks.some((t) => t.status === 'stuck')
      ) {
        return false;
      }

      if (!query) return true;

      const matchesHeader =
        emp.employee_name.toLowerCase().includes(query) ||
        emp.department.toLowerCase().includes(query);

      if (matchesHeader) return true;

      const matchesTasks =
        emp.active_tasks.some((t) =>
          t.task_title.toLowerCase().includes(query)
        ) ||
        emp.completed_tasks.some((t) =>
          t.task_title.toLowerCase().includes(query)
        );

      return matchesTasks;
    });
  }, [employees, searchQuery, activeFilter]);

  async function handleCreateTask(payload: CreateTaskPayload) {
    const created = await createTask(payload);
    setEmployees((prev) => {
      const key = created.employee_name.trim().toLowerCase();
      const existingIndex = prev.findIndex(
        (emp) => emp.employee_name.trim().toLowerCase() === key
      );

      if (existingIndex === -1) {
        const newGroup: EmployeeGroup = {
          employee_name: created.employee_name,
          department: created.department,
          active_tasks: created.status === 'done' ? [] : [created],
          completed_tasks: created.status === 'done' ? [created] : [],
        };
        return [...prev, newGroup].sort((a, b) =>
          a.employee_name.localeCompare(b.employee_name)
        );
      }

      return prev.map((emp, idx) => {
        if (idx !== existingIndex) return emp;
        return {
          ...emp,
          department: created.department || emp.department,
          active_tasks:
            created.status === 'done'
              ? emp.active_tasks
              : [created, ...emp.active_tasks],
          completed_tasks:
            created.status === 'done'
              ? [created, ...emp.completed_tasks]
              : emp.completed_tasks,
        };
      });
    });

    showToast(`Added task for ${created.employee_name}`);
  }

  async function handleStatusChange(taskId: number, status: TaskStatus) {
    const updated = await updateTaskStatus(taskId, status);

    setEmployees((prev) =>
      prev.map((emp) => {
        const hasInActive = emp.active_tasks.some((t) => t.id === taskId);
        const hasInDone = emp.completed_tasks.some((t) => t.id === taskId);
        if (!hasInActive && !hasInDone) return emp;

        const remainingActive = emp.active_tasks.filter((t) => t.id !== taskId);
        const remainingDone = emp.completed_tasks.filter(
          (t) => t.id !== taskId
        );

        if (updated.status === 'done') {
          return {
            ...emp,
            active_tasks: remainingActive,
            completed_tasks: [updated, ...remainingDone],
          };
        }

        return {
          ...emp,
          active_tasks: [updated, ...remainingActive],
          completed_tasks: remainingDone,
        };
      })
    );

    if (status === 'done') {
      showToast('Task marked as done');
    } else if (status === 'stuck') {
      showToast('Task flagged as stuck');
    } else {
      showToast('Task moved back to In Progress');
    }
  }

  async function handleDeleteTask(taskId: number) {
    await deleteTask(taskId);
    setEmployees((prev) =>
      prev
        .map((emp) => ({
          ...emp,
          active_tasks: emp.active_tasks.filter((t) => t.id !== taskId),
          completed_tasks: emp.completed_tasks.filter((t) => t.id !== taskId),
        }))
        .filter(
          (emp) =>
            emp.active_tasks.length > 0 || emp.completed_tasks.length > 0
        )
    );
    showToast('Task deleted');
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <TopBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        counts={counts}
        onOpenModal={() => setIsModalOpen(true)}
      />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {isLoading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-48 animate-pulse rounded-xl border border-slate-200 bg-white p-5"
              >
                <div className="h-5 w-40 rounded bg-slate-200" />
                <div className="mt-4 h-20 rounded-lg bg-slate-100" />
              </div>
            ))}
          </div>
        ) : loadError ? (
          <div className="mx-auto max-w-lg rounded-xl border border-red-200 bg-white p-6 text-center shadow-xs">
            <AlertCircle className="mx-auto h-8 w-8 text-red-500" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">
              Could not connect to Team Work Review API
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">{loadError}</p>
            <button
              type="button"
              onClick={() => void loadTasks()}
              className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
            >
              Retry
            </button>
          </div>
        ) : filteredEmployees.length === 0 ? (
          <div className="mx-auto max-w-md rounded-xl border border-slate-200 bg-white px-6 py-12 text-center shadow-xs">
            <SearchX className="mx-auto h-8 w-8 text-slate-400" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">
              No matching team members
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {employees.length === 0
                ? 'Add your first work update to get started.'
                : 'Try adjusting your search or clearing the status filter.'}
            </p>
            {(searchQuery || activeFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveFilter('all');
                }}
                className="mt-4 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
            {filteredEmployees.map((employee) => (
              <EmployeeCard
                key={employee.employee_name}
                employee={employee}
                onStatusChange={handleStatusChange}
                onDeleteTask={handleDeleteTask}
              />
            ))}
          </div>
        )}
      </main>

      <UpdateWorkModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        employees={employees}
        onSubmit={handleCreateTask}
      />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 bottom-4 z-50 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-lg"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}

export default App;
