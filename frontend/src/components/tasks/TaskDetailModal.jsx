import { useState } from 'react';
import { Calendar, FolderKanban, Pencil, Trash2 } from 'lucide-react';

import Modal from '../common/Modal.jsx';
import Button from '../common/Button.jsx';
import { PriorityBadge, StatusBadge, Tag } from '../common/Badge.jsx';
import { TASK_STATUSES } from '../../utils/constants.js';
import { formatDate, dueLabel, relativeTime } from '../../utils/format.js';

export default function TaskDetailModal({ open, onClose, task, onEdit, onDelete, onStatusChange, busy = false }) {
  const [status, setStatus] = useState('');

  if (!task) return null;

  const currentStatus = status || task.status;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={task.title}
      size="lg"
      footer={
        <>
          <Button variant="ghost" icon={Trash2} onClick={() => onDelete?.(task)}>
            Delete
          </Button>
          <div className="flex-1" />
          <Button variant="secondary" icon={Pencil} onClick={() => onEdit?.(task)}>
            Edit
          </Button>
          <Button
            loading={busy}
            disabled={currentStatus === task.status}
            onClick={async () => {
              await onStatusChange?.(task, currentStatus);
              setStatus('');
            }}
          >
            Save status
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={task.status} />
          <PriorityBadge priority={task.priority} />
          {task.isOverdue ? <span className="text-2xs font-medium text-danger">Overdue</span> : null}
        </div>

        <p className="whitespace-pre-line text-sm leading-6 text-muted">
          {task.description?.trim() ? task.description : 'No description yet.'}
        </p>

        <dl className="grid gap-3 border-t border-line pt-4 sm:grid-cols-2">
          <div className="flex items-start gap-2">
            <FolderKanban className="mt-0.5 h-4 w-4 text-muted" aria-hidden="true" />
            <div>
              <dt className="text-2xs uppercase tracking-wide text-muted">Project</dt>
              <dd className="text-sm text-ink">{task.project?.name || 'No project'}</dd>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <Calendar className="mt-0.5 h-4 w-4 text-muted" aria-hidden="true" />
            <div>
              <dt className="text-2xs uppercase tracking-wide text-muted">Due date</dt>
              <dd className="text-sm text-ink">
                {task.dueDate ? `${formatDate(task.dueDate)} · ${dueLabel(task.dueDate)}` : 'No due date'}
              </dd>
            </div>
          </div>
        </dl>

        {task.tags?.length ? (
          <div>
            <p className="mb-1.5 text-2xs uppercase tracking-wide text-muted">Tags</p>
            <div className="flex flex-wrap gap-1.5">
              {task.tags.map((tag) => (
                <Tag key={tag}>{tag}</Tag>
              ))}
            </div>
          </div>
        ) : null}

        <div className="rounded-md border border-line bg-canvas/60 p-3">
          <label htmlFor="task-detail-status" className="label">
            Change status
          </label>
          <select
            id="task-detail-status"
            value={currentStatus}
            onChange={(event) => setStatus(event.target.value)}
            className="h-9 w-full rounded-md border border-line bg-surface px-3 text-sm sm:w-56"
          >
            {TASK_STATUSES.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>

        <p className="text-2xs text-muted">
          Created {relativeTime(task.createdAt)}
          {task.completedAt ? ` · Completed ${relativeTime(task.completedAt)}` : ''}
        </p>
      </div>
    </Modal>
  );
}
