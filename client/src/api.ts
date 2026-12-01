import type { EmployeeGroup, TaskStatus, WorkTask } from '../types';

export interface CreateTaskPayload {
  employee_name: string;
  department: string;
  task_title: string;
  status: TaskStatus;
}

async function handleResponse<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      typeof data.error === 'string' && data.error
        ? data.error
        : `Request failed with status ${res.status}`;
    throw new Error(message);
  }
  return data as T;
}

export async function fetchTasks(): Promise<EmployeeGroup[]> {
  const res = await fetch('/api/tasks');
  const data = await handleResponse<{ employees: EmployeeGroup[] }>(res);
  return data.employees;
}

export async function createTask(payload: CreateTaskPayload): Promise<WorkTask> {
  const res = await fetch('/api/tasks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await handleResponse<{ task: WorkTask }>(res);
  return data.task;
}

export async function updateTaskStatus(
  id: number,
  status: TaskStatus
): Promise<WorkTask> {
  const res = await fetch(`/api/tasks/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  const data = await handleResponse<{ task: WorkTask }>(res);
  return data.task;
}

export async function deleteTask(id: number): Promise<void> {
  const res = await fetch(`/api/tasks/${id}`, {
    method: 'DELETE',
  });
  await handleResponse<{ deleted: boolean; id: number }>(res);
}
