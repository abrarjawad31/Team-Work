import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { EmployeeGroup, TaskStatus } from '../types';
import type { CreateTaskPayload } from '../api';

interface UpdateWorkModalProps {
  isOpen: boolean;
  onClose: () => void;
  employees: EmployeeGroup[];
  onSubmit: (payload: CreateTaskPayload) => Promise<void>;
}

const NEW_EMPLOYEE_VALUE = '__new__';

const STATUS_OPTIONS: {
  value: TaskStatus;
  label: string;
  activeClass: string;
}[] = [
  {
    value: 'in_progress',
    label: 'In Progress',
    activeClass: 'border-blue-600 bg-blue-50 text-blue-700',
  },
  {
    value: 'stuck',
    label: 'Stuck',
    activeClass: 'border-red-600 bg-red-50 text-red-700',
  },
  {
    value: 'done',
    label: 'Done',
    activeClass: 'border-emerald-600 bg-emerald-50 text-emerald-700',
  },
];

export function UpdateWorkModal({
  isOpen,
  onClose,
  employees,
  onSubmit,
}: UpdateWorkModalProps) {
  const [selectedEmployee, setSelectedEmployee] = useState<string>('');
  const [newEmployeeName, setNewEmployeeName] = useState('');
  const [department, setDepartment] = useState('');
  const [taskTitle, setTaskTitle] = useState('');
  const [status, setStatus] = useState<TaskStatus>('in_progress');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    if (employees.length > 0) {
      setSelectedEmployee(employees[0].employee_name);
      setDepartment(employees[0].department);
    } else {
      setSelectedEmployee(NEW_EMPLOYEE_VALUE);
      setDepartment('');
    }
    setNewEmployeeName('');
    setTaskTitle('');
    setStatus('in_progress');
    setError('');
  }, [isOpen, employees]);

  if (!isOpen) return null;

  function handleEmployeeSelect(value: string) {
    setSelectedEmployee(value);
    if (value === NEW_EMPLOYEE_VALUE) {
      setDepartment('');
    } else {
      const match = employees.find((e) => e.employee_name === value);
      setDepartment(match?.department || '');
    }
  }

  async function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');

    const employeeName =
      selectedEmployee === NEW_EMPLOYEE_VALUE
        ? newEmployeeName.trim()
        : selectedEmployee.trim();

    if (!employeeName) {
      setError('Please enter or select an employee name.');
      return;
    }
    if (!taskTitle.trim()) {
      setError('Please enter a task description.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        employee_name: employeeName,
        department: department.trim(),
        task_title: taskTitle.trim(),
        status,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to save work update.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="update-work-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2
            id="update-work-modal-title"
            className="text-base font-semibold text-slate-900"
          >
            Update Work
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="space-y-4 p-5">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="employee-select"
              className="mb-1.5 block text-xs font-medium text-slate-700"
            >
              Employee Name
            </label>
            <select
              id="employee-select"
              value={selectedEmployee}
              onChange={(e) => handleEmployeeSelect(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-none"
            >
              {employees.map((emp) => (
                <option key={emp.employee_name} value={emp.employee_name}>
                  {emp.employee_name}
                </option>
              ))}
              <option value={NEW_EMPLOYEE_VALUE}>+ Add new employee...</option>
            </select>
          </div>

          {selectedEmployee === NEW_EMPLOYEE_VALUE && (
            <div>
              <label
                htmlFor="new-employee-name"
                className="mb-1.5 block text-xs font-medium text-slate-700"
              >
                New Employee Name
              </label>
              <input
                id="new-employee-name"
                type="text"
                maxLength={100}
                value={newEmployeeName}
                onChange={(e) => setNewEmployeeName(e.target.value)}
                placeholder="e.g., Jordan Lee"
                autoFocus
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-none"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="department-input"
              className="mb-1.5 block text-xs font-medium text-slate-700"
            >
              Department / Role
            </label>
            <input
              id="department-input"
              type="text"
              maxLength={100}
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="e.g., Engineering, Design, Product"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="task-description"
              className="mb-1.5 block text-xs font-medium text-slate-700"
            >
              Task Description
            </label>
            <textarea
              id="task-description"
              rows={3}
              maxLength={255}
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="What are they working on?"
              className="w-full resize-none rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 focus:outline-none"
            />
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-medium text-slate-700">
              Status
            </span>
            <div className="grid grid-cols-3 gap-2">
              {STATUS_OPTIONS.map((option) => {
                const isSelected = status === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setStatus(option.value)}
                    className={`rounded-lg border px-3 py-2 text-xs font-medium transition ${
                      isSelected
                        ? option.activeClass
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : 'Save Work'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
