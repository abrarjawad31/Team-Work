export type TaskStatus = 'in_progress' | 'stuck' | 'done';

export type ViewTab = 'employees' | 'projects';

export type EmployeeFilterStatus = 'all' | 'working' | 'idle';

export type ProjectFilterStatus = 'all' | 'in_progress' | 'stuck' | 'done';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  department: string;
  created_at: string;
}

export interface SubtaskAttachment {
  id: string;
  subtask_id: string;
  file_name: string;
  file_path: string;
  file_url: string;
  file_type: string;
  file_size: number;
  uploaded_by: string | null;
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
  attachments: SubtaskAttachment[];
}

export interface ProjectTask {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  due_date: string | null;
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
