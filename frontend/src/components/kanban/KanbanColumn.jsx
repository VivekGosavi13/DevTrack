import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Plus } from 'lucide-react';

import KanbanCard from './KanbanCard.jsx';
import { STATUS_DOT } from '../../utils/constants.js';
import { cn } from '../../utils/cn.js';

export default function KanbanColumn({ status, tasks, onAddTask, onOpenTask, accent }) {
  const { setNodeRef, isOver } = useDroppable({ id: status, data: { status } });

  return (
    <section
      className={cn(
        'flex w-[17.5rem] shrink-0 flex-col rounded-lg border bg-canvas/50 sm:w-auto sm:shrink',
        isOver ? 'border-accent/60 bg-accent-50/40' : 'border-line'
      )}
      aria-label={`${status} column`}
    >
      <header className="flex items-center justify-between gap-2 border-b border-line px-3 py-2.5">
        <div className="flex items-center gap-2">
          <span className={cn('h-2 w-2 rounded-full', STATUS_DOT[status])} aria-hidden="true" />
          <h2 className="text-xs font-semibold uppercase tracking-wide text-ink">{status}</h2>
          <span className="rounded bg-white px-1.5 py-0.5 text-2xs font-medium text-muted ring-1 ring-line">{tasks.length}</span>
        </div>
        <button
          type="button"
          onClick={() => onAddTask(status)}
          className="rounded p-1 text-muted transition-colors hover:bg-white hover:text-ink"
          aria-label={`Add task to ${status}`}
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </header>

      <div ref={setNodeRef} className="flex min-h-[12rem] flex-1 flex-col gap-2 overflow-y-auto p-2">
        <SortableContext items={tasks.map((task) => task.id)} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <KanbanCard key={task.id} task={task} onOpen={onOpenTask} />
          ))}
        </SortableContext>

        {tasks.length === 0 ? (
          <p className="m-auto py-6 text-center text-2xs text-muted">Drop tasks here</p>
        ) : null}
      </div>
      <span className="sr-only">{accent}</span>
    </section>
  );
}
