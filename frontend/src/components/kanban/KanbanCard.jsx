import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { CalendarDays, GripVertical } from 'lucide-react';

import { PriorityBadge, Tag } from '../common/Badge.jsx';
import { dueLabel, formatShortDate } from '../../utils/format.js';
import { cn } from '../../utils/cn.js';

export function KanbanCardBody({ task, dragging = false }) {
  return (
    <div
      className={cn(
        'rounded-lg border border-line bg-surface p-3 shadow-card transition-shadow',
        dragging ? 'rotate-1 shadow-pop' : 'hover:border-slate-300'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium leading-5 text-ink">{task.title}</p>
        <PriorityBadge priority={task.priority} className="shrink-0" />
      </div>

      {task.description ? <p className="mt-1 line-clamp-2 text-2xs leading-4 text-muted">{task.description}</p> : null}

      {task.project ? (
        <p className="mt-2 flex items-center gap-1.5 text-2xs text-muted">
          <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: task.project.color }} aria-hidden="true" />
          <span className="truncate">{task.project.name}</span>
        </p>
      ) : null}

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {task.tags?.slice(0, 2).map((tag) => (
          <Tag key={tag}>{tag}</Tag>
        ))}
        {task.dueDate ? (
          <span className={cn('ml-auto flex items-center gap-1 text-2xs', task.isOverdue ? 'font-medium text-danger' : 'text-muted')}>
            <CalendarDays className="h-3 w-3" aria-hidden="true" />
            {formatShortDate(task.dueDate)}
          </span>
        ) : null}
      </div>
    </div>
  );
}

/**
 * A draggable board card. The whole card is the drag handle; a click without
 * movement still opens the task, because the pointer sensor needs 6px of travel
 * before a drag starts.
 */
export default function KanbanCard({ task, onOpen }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id, data: { task } });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.35 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="group relative cursor-grab touch-none active:cursor-grabbing"
    >
      <button
        type="button"
        onClick={() => onOpen?.(task)}
        className="block w-full text-left focus-visible:outline-none"
        aria-label={`Open task ${task.title}`}
      >
        <KanbanCardBody task={task} />
      </button>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-1 top-1/2 hidden -translate-y-1/2 rounded p-1 text-slate-300 group-hover:block"
      >
        <GripVertical className="h-3.5 w-3.5" />
      </span>
    </div>
  );
}
