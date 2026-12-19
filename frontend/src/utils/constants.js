export const TASK_STATUSES = ['To Do', 'In Progress', 'In Review', 'Done'];

export const TASK_PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];

export const PROJECT_STATUSES = ['Planning', 'Active', 'On Hold', 'Completed', 'Archived'];

export const PROJECT_COLORS = [
  '#6366F1',
  '#0EA5E9',
  '#16A34A',
  '#D97706',
  '#DC2626',
  '#8B5CF6',
  '#EC4899',
  '#64748B',
];

export const PRIORITY_BADGE = {
  Low: 'bg-slate-100 text-slate-600 border-slate-200',
  Medium: 'bg-sky-50 text-sky-700 border-sky-200',
  High: 'bg-warning-50 text-warning border-amber-200',
  Urgent: 'bg-danger-50 text-danger border-red-200',
};

export const STATUS_BADGE = {
  'To Do': 'bg-slate-100 text-slate-600 border-slate-200',
  'In Progress': 'bg-accent-50 text-accent-600 border-indigo-200',
  'In Review': 'bg-violet-50 text-violet-700 border-violet-200',
  Done: 'bg-success-50 text-success border-green-200',
};

export const PROJECT_STATUS_BADGE = {
  Planning: 'bg-slate-100 text-slate-600 border-slate-200',
  Active: 'bg-accent-50 text-accent-600 border-indigo-200',
  'On Hold': 'bg-warning-50 text-warning border-amber-200',
  Completed: 'bg-success-50 text-success border-green-200',
  Archived: 'bg-slate-100 text-slate-500 border-slate-200',
};

export const STATUS_DOT = {
  'To Do': 'bg-slate-400',
  'In Progress': 'bg-accent',
  'In Review': 'bg-violet-500',
  Done: 'bg-success',
};

export const ACTIVITY_ICON = {
  'project.created': 'folder',
  'project.updated': 'edit',
  'project.archived': 'archive',
  'project.restored': 'restore',
  'project.deleted': 'trash',
  'task.created': 'plus',
  'task.updated': 'edit',
  'task.completed': 'check',
  'task.reopened': 'rotate',
  'task.deleted': 'trash',
};

export const SORT_OPTIONS_PROJECTS = [
  { value: '-createdAt', label: 'Newest first' },
  { value: 'createdAt', label: 'Oldest first' },
  { value: 'name', label: 'Name A to Z' },
  { value: '-name', label: 'Name Z to A' },
  { value: '-progress', label: 'Progress high to low' },
  { value: 'progress', label: 'Progress low to high' },
  { value: 'dueDate', label: 'Target date' },
];

export const SORT_OPTIONS_TASKS = [
  { value: '-createdAt', label: 'Newest first' },
  { value: 'dueDate', label: 'Due date' },
  { value: '-dueDate', label: 'Due date, latest first' },
  { value: 'priority', label: 'Priority' },
  { value: 'title', label: 'Title A to Z' },
];
