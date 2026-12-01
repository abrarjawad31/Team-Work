import { supabase } from './lib/supabase';
import type { Profile, ProjectTask, Subtask, TaskStatus } from './types';

function requireClient() {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to client/.env.'
    );
  }
  return supabase;
}

export function calculateProgress(
  status: TaskStatus,
  subtasks: Subtask[]
): number {
  if (status === 'done') return 100;
  if (subtasks.length === 0) return 0;
  const completedCount = subtasks.filter((s) => s.status === 'done').length;
  return Math.round((completedCount / subtasks.length) * 100);
}

export async function fetchDashboardData(): Promise<{
  profiles: Profile[];
  projects: ProjectTask[];
}> {
  const client = requireClient();

  const [profilesRes, tasksRes, assigneesRes, subtasksRes] = await Promise.all([
    client
      .from('profiles')
      .select('id, full_name, email, department, created_at')
      .order('full_name', { ascending: true }),
    client
      .from('tasks')
      .select(
        'id, title, description, status, created_by, created_at, updated_at, completed_at'
      )
      .order('updated_at', { ascending: false }),
    client.from('task_assignees').select('task_id, employee_id'),
    client
      .from('subtasks')
      .select(
        'id, task_id, title, status, assigned_to, created_by, created_at, updated_at, completed_at'
      )
      .order('created_at', { ascending: true }),
  ]);

  if (profilesRes.error) throw new Error(profilesRes.error.message);
  if (tasksRes.error) throw new Error(tasksRes.error.message);
  if (assigneesRes.error) throw new Error(assigneesRes.error.message);
  if (subtasksRes.error) throw new Error(subtasksRes.error.message);

  const profiles = (profilesRes.data || []) as Profile[];
  const profileMap = new Map(profiles.map((p) => [p.id, p]));

  const assigneesByTask = new Map<string, Profile[]>();
  for (const row of assigneesRes.data || []) {
    const profile = profileMap.get(row.employee_id);
    if (!profile) continue;
    const list = assigneesByTask.get(row.task_id) || [];
    list.push(profile);
    assigneesByTask.set(row.task_id, list);
  }

  const subtasksByTask = new Map<string, Subtask[]>();
  for (const sub of (subtasksRes.data || []) as Subtask[]) {
    const list = subtasksByTask.get(sub.task_id) || [];
    list.push(sub);
    subtasksByTask.set(sub.task_id, list);
  }

  const projects: ProjectTask[] = (tasksRes.data || []).map((task) => {
    const taskSubtasks = subtasksByTask.get(task.id) || [];
    const status = task.status as TaskStatus;
    return {
      ...task,
      description: task.description || '',
      status,
      assignees: assigneesByTask.get(task.id) || [],
      subtasks: taskSubtasks,
      progress: calculateProgress(status, taskSubtasks),
    };
  });

  return { profiles, projects };
}

export async function createProjectTask(payload: {
  title: string;
  description: string;
  status: TaskStatus;
  createdBy: string;
  assigneeIds: string[];
}): Promise<void> {
  const client = requireClient();

  const { data: task, error: taskError } = await client
    .from('tasks')
    .insert({
      title: payload.title,
      description: payload.description,
      status: payload.status,
      created_by: payload.createdBy,
      completed_at: payload.status === 'done' ? new Date().toISOString() : null,
    })
    .select('id')
    .single();

  if (taskError) throw new Error(taskError.message);

  const uniqueAssignees = Array.from(new Set(payload.assigneeIds));
  if (uniqueAssignees.length > 0) {
    const { error: assignError } = await client.from('task_assignees').insert(
      uniqueAssignees.map((employeeId) => ({
        task_id: task.id,
        employee_id: employeeId,
      }))
    );
    if (assignError) throw new Error(assignError.message);
  }
}

export async function updateProjectStatus(
  taskId: string,
  status: TaskStatus
): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('tasks')
    .update({
      status,
      completed_at: status === 'done' ? new Date().toISOString() : null,
    })
    .eq('id', taskId);

  if (error) throw new Error(error.message);
}

export async function deleteProjectTask(taskId: string): Promise<void> {
  const client = requireClient();
  const { error } = await client.from('tasks').delete().eq('id', taskId);
  if (error) throw new Error(error.message);
}

export async function addAssigneeToTask(
  taskId: string,
  employeeId: string
): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('task_assignees')
    .insert({ task_id: taskId, employee_id: employeeId });

  if (error && !error.message.includes('duplicate')) {
    throw new Error(error.message);
  }
}

export async function removeAssigneeFromTask(
  taskId: string,
  employeeId: string
): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('task_assignees')
    .delete()
    .eq('task_id', taskId)
    .eq('employee_id', employeeId);

  if (error) throw new Error(error.message);
}

export async function createSubtask(payload: {
  taskId: string;
  title: string;
  assignedTo: string;
  createdBy: string;
}): Promise<void> {
  const client = requireClient();
  const { error } = await client.from('subtasks').insert({
    task_id: payload.taskId,
    title: payload.title,
    status: 'in_progress',
    assigned_to: payload.assignedTo,
    created_by: payload.createdBy,
  });

  if (error) throw new Error(error.message);
}

export async function updateSubtaskStatus(
  subtaskId: string,
  status: TaskStatus
): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('subtasks')
    .update({
      status,
      completed_at: status === 'done' ? new Date().toISOString() : null,
    })
    .eq('id', subtaskId);

  if (error) throw new Error(error.message);
}

export async function deleteSubtask(subtaskId: string): Promise<void> {
  const client = requireClient();
  const { error } = await client.from('subtasks').delete().eq('id', subtaskId);
  if (error) throw new Error(error.message);
}
