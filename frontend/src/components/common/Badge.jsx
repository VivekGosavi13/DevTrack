import { cn } from '../../utils/cn.js';
import { PRIORITY_BADGE, PROJECT_STATUS_BADGE, STATUS_BADGE } from '../../utils/constants.js';

function Base({ children, className }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-2xs font-medium leading-5',
        className
      )}
    >
      {children}
    </span>
  );
}

export function PriorityBadge({ priority, className }) {
  if (!priority) return null;
  return <Base className={cn(PRIORITY_BADGE[priority] || 'bg-slate-100 text-slate-600 border-slate-200', className)}>{priority}</Base>;
}

export function StatusBadge({ status, className }) {
  if (!status) return null;
  return <Base className={cn(STATUS_BADGE[status] || 'bg-slate-100 text-slate-600 border-slate-200', className)}>{status}</Base>;
}

export function ProjectStatusBadge({ status, className }) {
  if (!status) return null;
  return (
    <Base className={cn(PROJECT_STATUS_BADGE[status] || 'bg-slate-100 text-slate-600 border-slate-200', className)}>{status}</Base>
  );
}

export function Tag({ children }) {
  return (
    <span className="inline-flex items-center rounded border border-line bg-canvas px-1.5 py-0.5 text-2xs font-medium text-muted">
      {children}
    </span>
  );
}

export default Base;
