export type TaskStatus = 'in_progress' | 'stuck' | 'done';

export type FilterStatus = 'all' | 'in_progress' | 'stuck' | 'idle';

export interface WorkTask {
  id: number;
  employee_name: string;
  department: string;
  task_title: string;
  status: TaskStatus;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
}

export interface EmployeeGroup {
  employee_name: string;
  department: string;
  active_tasks: WorkTask[];
  completed_tasks: WorkTask[];
}
