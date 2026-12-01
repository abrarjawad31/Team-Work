import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { AlertCircle, CheckCircle2, SearchX } from 'lucide-react';
import {
  addAssigneeToTask,
  createProjectTask,
  createSubtask,
  deleteProjectTask,
  deleteSubtask,
  fetchDashboardData,
  removeAssigneeFromTask,
  updateProjectStatus,
  updateSubtaskStatus,
} from './api';
import { supabase } from './lib/supabase';
import type {
  EmployeeFilterStatus,
  EmployeeSummary,
  Profile,
  ProjectFilterStatus,
  ProjectTask,
  SubtaskWithProject,
  TaskStatus,
  ViewTab,
} from './types';
import { AuthScreen } from './components/AuthScreen';
import { TopBar } from './components/TopBar';
import { EmployeeCard } from './components/EmployeeCard';
import { ProjectCard } from './components/ProjectCard';
import { CreateTaskModal } from './components/CreateTaskModal';

export function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [projects, setProjects] = useState<ProjectTask[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ViewTab>('employees');
  const [searchQuery, setSearchQuery] = useState('');
  const [employeeFilter, setEmployeeFilter] =
    useState<EmployeeFilterStatus>('all');
  const [projectFilter, setProjectFilter] =
    useState<ProjectFilterStatus>('all');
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

  useEffect(() => {
    if (!supabase) {
      setAuthReady(true);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthReady(true);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => subscription.unsubscribe();
  }, []);

  const loadData = useCallback(async () => {
    if (!session) return;
    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await fetchDashboardData();
      setProfiles(data.profiles);
      setProjects(data.projects);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Failed to load workspace data from Supabase.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [session]);

  useEffect(() => {
    if (session) {
      void loadData();
    }
  }, [session, loadData]);

  const currentUser = useMemo(() => {
    if (!session?.user) return null;
    return (
      profiles.find((p) => p.id === session.user.id) || {
        id: session.user.id,
        full_name:
          (session.user.user_metadata?.full_name as string) ||
          session.user.email ||
          'Employee',
        email: session.user.email || '',
        department: (session.user.user_metadata?.department as string) || '',
        created_at: session.user.created_at,
      }
    );
  }, [profiles, session]);

  const employeeSummaries = useMemo<EmployeeSummary[]>(() => {
    return profiles.map((profile) => {
      const assignedProjects = projects.filter((p) =>
        p.assignees.some((a) => a.id === profile.id)
      );

      const activeProjects = assignedProjects.filter(
        (p) => p.status !== 'done'
      );
      const completedProjects = assignedProjects.filter(
        (p) => p.status === 'done'
      );

      const allSubtasks: SubtaskWithProject[] = [];
      for (const proj of projects) {
        for (const sub of proj.subtasks) {
          if (sub.assigned_to === profile.id) {
            allSubtasks.push({ ...sub, project_title: proj.title });
          }
        }
      }

      const activeSubtasks = allSubtasks.filter((s) => s.status !== 'done');
      const completedSubtasks = allSubtasks.filter((s) => s.status === 'done');

      return {
        profile,
        activeProjects,
        completedProjects,
        activeSubtasks,
        completedSubtasks,
      };
    });
  }, [profiles, projects]);

  const employeeCounts = useMemo(() => {
    let in_progress = 0;
    let stuck = 0;
    let idle = 0;

    for (const emp of employeeSummaries) {
      const hasActive =
        emp.activeProjects.length > 0 || emp.activeSubtasks.length > 0;
      if (!hasActive) {
        idle += 1;
      } else {
        if (
          emp.activeProjects.some((p) => p.status === 'in_progress') ||
          emp.activeSubtasks.some((s) => s.status === 'in_progress')
        ) {
          in_progress += 1;
        }
        if (
          emp.activeProjects.some((p) => p.status === 'stuck') ||
          emp.activeSubtasks.some((s) => s.status === 'stuck')
        ) {
          stuck += 1;
        }
      }
    }

    return {
      all: employeeSummaries.length,
      in_progress,
      stuck,
      idle,
    };
  }, [employeeSummaries]);

  const projectCounts = useMemo(() => {
    return {
      all: projects.length,
      in_progress: projects.filter((p) => p.status === 'in_progress').length,
      stuck: projects.filter((p) => p.status === 'stuck').length,
      done: projects.filter((p) => p.status === 'done').length,
    };
  }, [projects]);

  const filteredEmployees = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return employeeSummaries.filter((emp) => {
      const isIdle =
        emp.activeProjects.length === 0 && emp.activeSubtasks.length === 0;

      if (employeeFilter === 'idle' && !isIdle) return false;
      if (
        employeeFilter === 'in_progress' &&
        !emp.activeProjects.some((p) => p.status === 'in_progress') &&
        !emp.activeSubtasks.some((s) => s.status === 'in_progress')
      ) {
        return false;
      }
      if (
        employeeFilter === 'stuck' &&
        !emp.activeProjects.some((p) => p.status === 'stuck') &&
        !emp.activeSubtasks.some((s) => s.status === 'stuck')
      ) {
        return false;
      }

      if (!query) return true;

      if (
        emp.profile.full_name.toLowerCase().includes(query) ||
        emp.profile.department.toLowerCase().includes(query)
      ) {
        return true;
      }

      return (
        emp.activeProjects.some((p) => p.title.toLowerCase().includes(query)) ||
        emp.completedProjects.some((p) =>
          p.title.toLowerCase().includes(query)
        ) ||
        emp.activeSubtasks.some((s) => s.title.toLowerCase().includes(query)) ||
        emp.completedSubtasks.some((s) => s.title.toLowerCase().includes(query))
      );
    });
  }, [employeeSummaries, employeeFilter, searchQuery]);

  const filteredProjects = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return projects.filter((proj) => {
      if (projectFilter !== 'all' && proj.status !== projectFilter) {
        return false;
      }
      if (!query) return true;

      return (
        proj.title.toLowerCase().includes(query) ||
        proj.description.toLowerCase().includes(query) ||
        proj.assignees.some((a) => a.full_name.toLowerCase().includes(query)) ||
        proj.subtasks.some((s) => s.title.toLowerCase().includes(query))
      );
    });
  }, [projects, projectFilter, searchQuery]);

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Loading workspace...
      </div>
    );
  }

  if (!session) {
    return <AuthScreen />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <TopBar
        currentUser={currentUser}
        onSignOut={() => void supabase?.auth.signOut()}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        employeeFilter={employeeFilter}
        onEmployeeFilterChange={setEmployeeFilter}
        employeeCounts={employeeCounts}
        projectFilter={projectFilter}
        onProjectFilterChange={setProjectFilter}
        projectCounts={projectCounts}
        onOpenNewTaskModal={() => setIsModalOpen(true)}
      />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {isLoading && profiles.length === 0 ? (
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
              Could not load workspace data
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">{loadError}</p>
            <button
              type="button"
              onClick={() => void loadData()}
              className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
            >
              Retry
            </button>
          </div>
        ) : activeTab === 'employees' ? (
          filteredEmployees.length === 0 ? (
            <div className="mx-auto max-w-md rounded-xl border border-slate-200 bg-white px-6 py-12 text-center shadow-xs">
              <SearchX className="mx-auto h-8 w-8 text-slate-400" />
              <h2 className="mt-3 text-base font-semibold text-slate-900">
                No matching employees
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Try adjusting your search or clearing the status filter.
              </p>
              {(searchQuery || employeeFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setEmployeeFilter('all');
                  }}
                  className="mt-4 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
              {filteredEmployees.map((emp) => (
                <EmployeeCard
                  key={emp.profile.id}
                  employee={emp}
                  isCurrentUser={emp.profile.id === session.user.id}
                  onSubtaskStatusChange={async (subtaskId, status) => {
                    await updateSubtaskStatus(subtaskId, status);
                    await loadData();
                    showToast(
                      status === 'done'
                        ? 'Subtask marked done'
                        : status === 'stuck'
                          ? 'Subtask flagged stuck'
                          : 'Subtask resumed'
                    );
                  }}
                  onOpenProject={() => setActiveTab('projects')}
                />
              ))}
            </div>
          )
        ) : filteredProjects.length === 0 ? (
          <div className="mx-auto max-w-md rounded-xl border border-slate-200 bg-white px-6 py-12 text-center shadow-xs">
            <SearchX className="mx-auto h-8 w-8 text-slate-400" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">
              No projects or tasks yet
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {projects.length === 0
                ? 'Click "+ New Task" to create a project and appoint employees.'
                : 'Try adjusting your search or status filter.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
            {filteredProjects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                allProfiles={profiles}
                currentUserId={session.user.id}
                onProjectStatusChange={async (taskId, status) => {
                  await updateProjectStatus(taskId, status);
                  await loadData();
                  showToast('Project status updated');
                }}
                onDeleteProject={async (taskId) => {
                  await deleteProjectTask(taskId);
                  await loadData();
                  showToast('Project deleted');
                }}
                onAddAssignee={async (taskId, employeeId) => {
                  await addAssigneeToTask(taskId, employeeId);
                  await loadData();
                  showToast('Employee appointed to project');
                }}
                onRemoveAssignee={async (taskId, employeeId) => {
                  await removeAssigneeFromTask(taskId, employeeId);
                  await loadData();
                  showToast('Employee removed from project');
                }}
                onAddSubtask={async (taskId, title, assignedTo) => {
                  await createSubtask({
                    taskId,
                    title,
                    assignedTo,
                    createdBy: session.user.id,
                  });
                  await loadData();
                  showToast('Subtask added');
                }}
                onSubtaskStatusChange={async (subtaskId, status: TaskStatus) => {
                  await updateSubtaskStatus(subtaskId, status);
                  await loadData();
                  showToast('Subtask updated');
                }}
                onDeleteSubtask={async (subtaskId) => {
                  await deleteSubtask(subtaskId);
                  await loadData();
                  showToast('Subtask deleted');
                }}
              />
            ))}
          </div>
        )}
      </main>

      <CreateTaskModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        profiles={profiles}
        currentUserId={session.user.id}
        onSubmit={async (payload) => {
          await createProjectTask({
            ...payload,
            createdBy: session.user.id,
          });
          await loadData();
          setActiveTab('projects');
          showToast('Project / task created');
        }}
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
