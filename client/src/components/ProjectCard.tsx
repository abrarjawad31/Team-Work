import { useRef, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileText,
  Image as ImageIcon,
  Paperclip,
  Play,
  Plus,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import type { Profile, ProjectTask, TaskStatus } from '../types';
import { formatRelativeTime, formatShortDate } from '../utils/time';

interface ProjectCardProps {
  project: ProjectTask;
  allProfiles: Profile[];
  currentUserId: string;
  onProjectStatusChange: (taskId: string, status: TaskStatus) => Promise<void>;
  onDeleteProject: (taskId: string) => Promise<void>;
  onAddAssignee: (taskId: string, employeeId: string) => Promise<void>;
  onRemoveAssignee: (taskId: string, employeeId: string) => Promise<void>;
  onAddSubtask: (
    taskId: string,
    title: string,
    assignedTo: string
  ) => Promise<void>;
  onSubtaskStatusChange: (subtaskId: string, status: TaskStatus) => Promise<void>;
  onDeleteSubtask: (subtaskId: string) => Promise<void>;
  onUploadAttachment: (
    taskId: string,
    subtaskId: string,
    file: File
  ) => Promise<void>;
  onDeleteAttachment: (attachmentId: string, filePath: string) => Promise<void>;
}

export function ProjectCard({
  project,
  allProfiles,
  currentUserId,
  onProjectStatusChange,
  onDeleteProject,
  onAddAssignee,
  onRemoveAssignee,
  onAddSubtask,
  onSubtaskStatusChange,
  onDeleteSubtask,
  onUploadAttachment,
  onDeleteAttachment,
}: ProjectCardProps) {
  const [subtaskTitle, setSubtaskTitle] = useState('');
  const [isAddingSubtask, setIsAddingSubtask] = useState(false);
  const [showAddAssignee, setShowAddAssignee] = useState(false);
  const [isSubtasksExpanded, setIsSubtasksExpanded] = useState(false);
  const [uploadingSubtaskId, setUploadingSubtaskId] = useState<string | null>(
    null
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const targetSubtaskIdRef = useRef<string | null>(null);

  const isCreator = project.created_by === currentUserId;
  const isAssigned = project.assignees.some((a) => a.id === currentUserId);
  const canAddSubtask = isCreator || isAssigned;

  const unassignedProfiles = allProfiles.filter(
    (p) => !project.assignees.some((a) => a.id === p.id)
  );

  const profileMap = new Map(allProfiles.map((p) => [p.id, p]));

  const completedSubtasks = project.subtasks.filter(
    (s) => s.status === 'done'
  ).length;

  let statusBadgeClass = 'bg-blue-100 text-blue-700';
  let dotClass = 'bg-blue-600';
  let statusLabel = 'In Progress';
  let progressBarClass = 'bg-blue-600';

  if (project.status === 'stuck') {
    statusBadgeClass = 'bg-red-100 text-red-700';
    dotClass = 'bg-red-600';
    statusLabel = 'Stuck';
    progressBarClass = 'bg-red-500';
  } else if (project.status === 'done') {
    statusBadgeClass = 'bg-emerald-100 text-emerald-700';
    dotClass = 'bg-emerald-600';
    statusLabel = 'Done';
    progressBarClass = 'bg-emerald-500';
  }

  async function handleSubtaskSubmit(e: FormEvent) {
    e.preventDefault();
    if (!subtaskTitle.trim()) return;
    setIsAddingSubtask(true);
    try {
      await onAddSubtask(project.id, subtaskTitle.trim(), currentUserId);
      setSubtaskTitle('');
    } finally {
      setIsAddingSubtask(false);
    }
  }

  return (
    <article className="flex flex-col rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs transition hover:border-slate-300">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadgeClass}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${dotClass}`} />
              {statusLabel}
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-slate-400">
              <Clock className="h-3 w-3" />
              {formatRelativeTime(project.updated_at)}
            </span>
            {project.due_date && (
              <span
                className={`inline-flex items-center gap-1 text-xs ${
                  project.status !== 'done' &&
                  new Date(project.due_date) <
                    new Date(new Date().toDateString())
                    ? 'font-medium text-red-600'
                    : 'text-slate-500'
                }`}
              >
                <Calendar className="h-3 w-3" />
                Due {formatShortDate(project.due_date)}
              </span>
            )}
          </div>
          <h2 className="mt-2 text-base font-semibold text-slate-900">
            {project.title}
          </h2>
          {project.description && (
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              {project.description}
            </p>
          )}
        </div>

        {isCreator && (
          <button
            type="button"
            disabled={busyId === project.id}
            onClick={async () => {
              setBusyId(project.id);
              try {
                await onDeleteProject(project.id);
              } finally {
                setBusyId(null);
              }
            }}
            title="Delete project"
            aria-label={`Delete ${project.title}`}
            className="rounded p-1 text-slate-300 transition hover:bg-slate-100 hover:text-red-600"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Progress Bar & Percentage */}
      <div className="mt-4 rounded-lg border border-slate-100 bg-slate-50/70 p-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-slate-600">Progress</span>
          <span className="font-semibold text-slate-800 tabular-nums">
            {project.progress}%
            {project.subtasks.length > 0 && (
              <span className="ml-1.5 font-normal text-slate-400">
                ({completedSubtasks}/{project.subtasks.length} subtasks)
              </span>
            )}
          </span>
        </div>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            className={`h-full rounded-full transition-all duration-300 ${progressBarClass}`}
            style={{ width: `${project.progress}%` }}
          />
        </div>
      </div>

      {/* Appointed Employees */}
      <div className="mt-4">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            Appointed Employees
          </span>
          {isCreator && unassignedProfiles.length > 0 && (
            <button
              type="button"
              onClick={() => setShowAddAssignee((prev) => !prev)}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Add
            </button>
          )}
        </div>

        <div className="mt-2 flex flex-wrap gap-1.5">
          {project.assignees.length === 0 ? (
            <span className="text-xs text-slate-400">No employees assigned yet</span>
          ) : (
            project.assignees.map((member) => (
              <span
                key={member.id}
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-700"
              >
                {member.full_name}
                {isCreator && (
                  <button
                    type="button"
                    onClick={() => onRemoveAssignee(project.id, member.id)}
                    title={`Remove ${member.full_name}`}
                    className="ml-0.5 rounded-full text-slate-400 hover:text-red-600"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </span>
            ))
          )}
        </div>

        {isCreator && showAddAssignee && unassignedProfiles.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5 rounded-lg border border-slate-200 bg-slate-50 p-2">
            {unassignedProfiles.map((profile) => (
              <button
                key={profile.id}
                type="button"
                onClick={async () => {
                  await onAddAssignee(project.id, profile.id);
                  if (unassignedProfiles.length <= 1) setShowAddAssignee(false);
                }}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
              >
                <Plus className="h-3 w-3" />
                {profile.full_name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Subtasks Dropdown */}
      <div className="mt-4 border-t border-slate-100 pt-2.5">
        <button
          type="button"
          onClick={() => setIsSubtasksExpanded((prev) => !prev)}
          aria-expanded={isSubtasksExpanded}
          className="flex w-full items-center justify-between py-1 text-xs font-medium text-slate-600 transition hover:text-slate-900"
        >
          <span>View Subtasks ({project.subtasks.length})</span>
          <ChevronDown
            className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
              isSubtasksExpanded ? 'rotate-180' : ''
            }`}
          />
        </button>

        {isSubtasksExpanded && (
          <div className="mt-2 space-y-2 border-t border-slate-100 pt-2.5">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                const subtaskId = targetSubtaskIdRef.current;
                e.target.value = '';
                if (!file || !subtaskId) return;
                setUploadingSubtaskId(subtaskId);
                try {
                  await onUploadAttachment(project.id, subtaskId, file);
                } finally {
                  setUploadingSubtaskId(null);
                  targetSubtaskIdRef.current = null;
                }
              }}
            />

            {project.subtasks.length === 0 ? (
              <p className="text-xs text-slate-400">No subtasks added yet.</p>
            ) : (
              <ul className="space-y-1.5">
                {project.subtasks.map((sub) => {
                  const assignee = sub.assigned_to
                    ? profileMap.get(sub.assigned_to)
                    : null;
                  const isDone = sub.status === 'done';
                  const isStuck = sub.status === 'stuck';
                  const canEditSubtask =
                    sub.assigned_to === currentUserId ||
                    sub.created_by === currentUserId;
                  const isUploadingThis = uploadingSubtaskId === sub.id;

                  return (
                    <li
                      key={sub.id}
                      className="group rounded-lg border border-slate-100 bg-slate-50/50 px-3 py-2 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          {canEditSubtask ? (
                            <button
                              type="button"
                              onClick={() =>
                                onSubtaskStatusChange(
                                  sub.id,
                                  isDone ? 'in_progress' : 'done'
                                )
                              }
                              title={
                                isDone ? 'Reopen subtask' : 'Mark subtask done'
                              }
                              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                                isDone
                                  ? 'border-emerald-500 bg-emerald-500 text-white'
                                  : 'border-slate-300 bg-white hover:border-emerald-500'
                              }`}
                            >
                              {isDone && <Check className="h-3 w-3" />}
                            </button>
                          ) : (
                            <span
                              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                isDone
                                  ? 'border-emerald-500 bg-emerald-500 text-white'
                                  : 'border-slate-200 bg-slate-100'
                              }`}
                            >
                              {isDone && <Check className="h-3 w-3" />}
                            </span>
                          )}

                          <div className="min-w-0">
                            <span
                              className={`block truncate font-medium ${
                                isDone
                                  ? 'text-slate-400 line-through'
                                  : 'text-slate-700'
                              }`}
                            >
                              {sub.title}
                            </span>
                            {assignee && (
                              <span className="text-[11px] text-slate-400">
                                {assignee.full_name}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          {isStuck && (
                            <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-medium text-red-700">
                              Stuck
                            </span>
                          )}
                          {canEditSubtask && (
                            <button
                              type="button"
                              disabled={isUploadingThis}
                              onClick={() => {
                                targetSubtaskIdRef.current = sub.id;
                                fileInputRef.current?.click();
                              }}
                              title="Attach image or document"
                              className="rounded p-1 text-slate-400 transition hover:bg-slate-200/70 hover:text-blue-600 disabled:opacity-50"
                            >
                              <Paperclip className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {canEditSubtask && !isDone && (
                            <button
                              type="button"
                              onClick={() =>
                                onSubtaskStatusChange(
                                  sub.id,
                                  isStuck ? 'in_progress' : 'stuck'
                                )
                              }
                              title={isStuck ? 'Resume' : 'Flag stuck'}
                              className="rounded p-1 text-slate-400 opacity-0 transition group-hover:opacity-100 hover:bg-slate-200/70 hover:text-slate-700"
                            >
                              {isStuck ? (
                                <Play className="h-3 w-3" />
                              ) : (
                                <AlertTriangle className="h-3 w-3" />
                              )}
                            </button>
                          )}
                          {canEditSubtask && (
                            <button
                              type="button"
                              onClick={() => onDeleteSubtask(sub.id)}
                              title="Delete subtask"
                              className="rounded p-1 text-slate-300 opacity-0 transition group-hover:opacity-100 hover:bg-slate-200/70 hover:text-red-600"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>

                      {isUploadingThis && (
                        <p className="mt-1.5 pl-6 text-[11px] text-blue-600">
                          Uploading file...
                        </p>
                      )}

                      {sub.attachments.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5 pl-6">
                          {sub.attachments.map((att) => {
                            const isImage = att.file_type.startsWith('image/');
                            const canDeleteAtt =
                              att.uploaded_by === currentUserId;
                            return (
                              <span
                                key={att.id}
                                className="inline-flex max-w-full items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-700"
                              >
                                {isImage ? (
                                  <ImageIcon className="h-3 w-3 shrink-0 text-blue-500" />
                                ) : (
                                  <FileText className="h-3 w-3 shrink-0 text-slate-400" />
                                )}
                                <a
                                  href={att.file_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="max-w-[160px] truncate hover:text-blue-600 hover:underline"
                                  title={att.file_name}
                                >
                                  {att.file_name}
                                </a>
                                {canDeleteAtt && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onDeleteAttachment(att.id, att.file_path)
                                    }
                                    title="Remove attachment"
                                    className="ml-0.5 text-slate-400 hover:text-red-600"
                                  >
                                    <X className="h-3 w-3" />
                                  </button>
                                )}
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            {canAddSubtask ? (
              <form
                onSubmit={handleSubtaskSubmit}
                className="mt-2.5 flex gap-2"
              >
                <input
                  type="text"
                  value={subtaskTitle}
                  onChange={(e) => setSubtaskTitle(e.target.value)}
                  placeholder="Add a subtask to complete..."
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isAddingSubtask || !subtaskTitle.trim()}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-slate-800 disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </form>
            ) : (
              <p className="mt-2 text-[11px] text-slate-400">
                Only appointed employees can add subtasks here.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Project-level quick actions (only for appointed employees or creator) */}
      {canAddSubtask && (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
          {project.status !== 'done' ? (
            <>
              <button
                type="button"
                onClick={() => onProjectStatusChange(project.id, 'done')}
                className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 transition hover:bg-emerald-100"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Mark Project Done
              </button>
              <button
                type="button"
                onClick={() =>
                  onProjectStatusChange(
                    project.id,
                    project.status === 'stuck' ? 'in_progress' : 'stuck'
                  )
                }
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                  project.status === 'stuck'
                    ? 'border-blue-200 bg-white text-blue-700 hover:bg-blue-50'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700'
                }`}
              >
                {project.status === 'stuck' ? (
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
            </>
          ) : (
            <button
              type="button"
              onClick={() => onProjectStatusChange(project.id, 'in_progress')}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
            >
              <Play className="h-3 w-3" />
              Reopen Project
            </button>
          )}
        </div>
      )}
    </article>
  );
}
