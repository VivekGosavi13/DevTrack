import { Link } from 'react-router-dom';
import { CalendarClock } from 'lucide-react';

import { PriorityBadge } from '../common/Badge.jsx';
import EmptyState from '../common/EmptyState.jsx';
import { dueLabel, formatShortDate } from '../../utils/format.js';

export default function UpcomingDeadlines({ tasks = [], loading = false }) {
  return (
    <section className="card p-5" aria-labelledby="deadlines-heading">
      <div className="mb-3 flex items-center justify-between">
        <h2 id="deadlines-heading" className="text-sm font-semibold text-ink">
          Upcoming deadlines
        </h2>
        <Link to="/tasks?sort=dueDate" className="text-xs font-medium text-accent-600 hover:text-accent-700">
          All tasks
        </Link>
      </div>

      {loading ? (
        <div className="space-y-2">
          {[0, 1, 2].map((index) => (
            <div key={index} className="skeleton h-10 w-full" />
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <EmptyState compact icon={CalendarClock} title="Nothing due soon" description="Tasks with a due date will appear here." />
      ) : (
        <ul className="divide-y divide-line">
          {tasks.map((task) => (
            <li key={task.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
              <div className="min-w-0 flex-1">
                <Link to={`/tasks?task=${task.id}`} className="truncate text-sm font-medium text-ink hover:text-accent-600">
                  {task.title}
                </Link>
                <div className="mt-0.5 flex items-center gap-1.5 text-2xs text-muted">
                  <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: task.project?.color || '#64748B' }} aria-hidden="true" />
                  <span className="truncate">{task.project?.name || 'No project'}</span>
                </div>
              </div>
              <PriorityBadge priority={task.priority} />
              <div className="w-20 shrink-0 text-right">
                <p className="text-xs font-medium text-ink">{formatShortDate(task.dueDate)}</p>
                <p className="text-2xs text-muted">{dueLabel(task.dueDate)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
