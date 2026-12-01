export type TaskStatus = 'in_progress' | 'stuck' | 'done';

export type ViewTab = 'employees' | 'projects';

export type EmployeeFilterStatus = 'all' | 'in_progress' | 'stuck' | 'idle';

export type ProjectFilterStatus = 'all' | 'in_progress' | 'stuck' | 'done';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  department: string;
  created_at: string;
}

export interface Subtask {
  id: string;
  task_id: string;
  title: string;
  status: TaskStatus;
  assigned_to: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
}

export interface ProjectTask {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
  assignees: Profile[];
  subtasks: Subtask[];
  progress: number;
}

export interface SubtaskWithProject extends Subtask {
  project_title: string;
}

export interface EmployeeSummary {
  profile: Profile;
  activeProjects: ProjectTask[];
  completedProjects: ProjectTask[];
  activeSubtasks: SubtaskWithProject[];
  completedSubtasks: SubtaskWithProject[];
}
