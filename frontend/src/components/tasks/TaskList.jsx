import { Link } from 'react-router-dom';
import { CalendarDays, ListChecks, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';

import { PriorityBadge, StatusBadge, Tag } from '../common/Badge.jsx';
import EmptyState from '../common/EmptyState.jsx';
import { Skeleton } from '../common/Skeleton.jsx';
import { useClickOutside } from '../../hooks/useClickOutside.js';
import { dueLabel, formatShortDate } from '../../utils/format.js';

function RowMenu({ task, onEdit, onDelete }) {
  const [open, setOpen] = useState(false);
  const ref = useClickOutside(() => setOpen(false), open);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          setOpen((value) => !value);
        }}
        className="rounded-md p-1 text-muted transition-colors hover:bg-canvas hover:text-ink"
        aria-label={`Actions for ${task.title}`}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {open ? (
        <div role="menu" className="absolute right-0 top-7 z-30 w-40 rounded-md border border-line bg-surface p-1 shadow-pop">
          <button
            type="button"
            role="menuitem"
            onClick={(event) => {
              event.stopPropagation();
              setOpen(false);
              onEdit(task);
            }}
            className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm hover:bg-canvas"
          >
            <Pencil className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
            Edit
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={(event) => {
              event.stopPropagation();
              setOpen(false);
              onDelete(task);
            }}
            className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm text-danger hover:bg-danger-50"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Delete
          </button>
        </div>
      ) : null}
    </div>
  );
}

export default function TaskList({ tasks = [], loading = false, showProject = true, onOpen, onEdit, onDelete, emptyState }) {
  if (loading) {
    return (
      <div className="card divide-y divide-line">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="flex items-center gap-3 p-3">
            <Skeleton className="h-3 w-3 rounded-full" />
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className="ml-auto h-3 w-16" />
          </div>
        ))}
      </div>
    );
  }

  if (tasks.length === 0) {
    return emptyState || <EmptyState icon={ListChecks} title="No tasks found" description="Adjust the filters or create a new task." />;
  }

  return (
    <>
      {/* Desktop table */}
      <div className="card hidden overflow-visible md:block">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              <th className="table-head">Task</th>
              {showProject ? <th className="table-head">Project</th> : null}
              <th className="table-head">Status</th>
              <th className="table-head">Priority</th>
              <th className="table-head">Due</th>
              <th className="table-head w-10" aria-label="Actions" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {tasks.map((task) => (
              <tr
                key={task.id}
                className="cursor-pointer transition-colors hover:bg-canvas/60"
                onClick={() => onOpen?.(task)}
              >
                <td className="max-w-[22rem] px-4 py-2.5">
                  <p className="truncate font-medium text-ink">{task.title}</p>
                  <div className="mt-0.5 flex items-center gap-1.5">
                    {task.description ? <p className="truncate text-2xs text-muted">{task.description}</p> : null}
                    {task.tags?.slice(0, 2).map((tag) => (
                      <Tag key={tag}>{tag}</Tag>
                    ))}
                  </div>
                </td>
                {showProject ? (
                  <td className="px-4 py-2.5">
                    {task.project ? (
                      <Link
                        to={`/projects/${task.project.id}`}
                        onClick={(event) => event.stopPropagation()}
                        className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-ink"
                      >
                        <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: task.project.color }} aria-hidden="true" />
                        <span className="max-w-[10rem] truncate">{task.project.name}</span>
                      </Link>
                    ) : (
                      <span className="text-xs text-muted">—</span>
                    )}
                  </td>
                ) : null}
                <td className="px-4 py-2.5">
                  <StatusBadge status={task.status} />
                </td>
                <td className="px-4 py-2.5">
                  <PriorityBadge priority={task.priority} />
                </td>
                <td className="whitespace-nowrap px-4 py-2.5">
                  {task.dueDate ? (
                    <div>
                      <p className="text-xs text-ink">{formatShortDate(task.dueDate)}</p>
                      <p className={`text-2xs ${task.isOverdue ? 'font-medium text-danger' : 'text-muted'}`}>{dueLabel(task.dueDate)}</p>
                    </div>
                  ) : (
                    <span className="text-xs text-muted">No date</span>
                  )}
                </td>
                <td className="px-2 py-2.5">
                  <RowMenu task={task} onEdit={onEdit} onDelete={onDelete} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="space-y-2 md:hidden">
        {tasks.map((task) => (
          <button
            key={task.id}
            type="button"
            onClick={() => onOpen?.(task)}
            className="card block w-full p-3 text-left"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-medium text-ink">{task.title}</p>
              <PriorityBadge priority={task.priority} />
            </div>
            {task.project ? (
              <p className="mt-1 flex items-center gap-1.5 text-2xs text-muted">
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: task.project.color }} aria-hidden="true" />
                {task.project.name}
              </p>
            ) : null}
            <div className="mt-2 flex items-center justify-between">
              <StatusBadge status={task.status} />
              <span className={`flex items-center gap-1 text-2xs ${task.isOverdue ? 'font-medium text-danger' : 'text-muted'}`}>
                <CalendarDays className="h-3 w-3" aria-hidden="true" />
                {task.dueDate ? formatShortDate(task.dueDate) : 'No date'}
              </span>
            </div>
          </button>
        ))}
      </div>
    </>
  );
}
