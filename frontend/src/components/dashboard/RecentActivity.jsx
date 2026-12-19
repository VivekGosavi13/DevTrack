import { Link } from 'react-router-dom';
import { Activity, Archive, Check, FolderPlus, Pencil, RotateCcw, Trash2 } from 'lucide-react';

import EmptyState from '../common/EmptyState.jsx';
import { relativeTime } from '../../utils/format.js';
import { ACTIVITY_ICON } from '../../utils/constants.js';

const ICONS = {
  folder: FolderPlus,
  edit: Pencil,
  archive: Archive,
  restore: RotateCcw,
  trash: Trash2,
  plus: FolderPlus,
  check: Check,
  rotate: RotateCcw,
};

const TONES = {
  'task.completed': 'bg-success-50 text-success',
  'task.deleted': 'bg-danger-50 text-danger',
  'project.deleted': 'bg-danger-50 text-danger',
  'project.archived': 'bg-warning-50 text-warning',
};

export default function RecentActivity({ items = [], loading = false, showHeader = true }) {
  return (
    <section className="card p-5" aria-labelledby={showHeader ? 'activity-heading' : undefined}>
      {showHeader ? (
        <div className="mb-3 flex items-center justify-between">
          <h2 id="activity-heading" className="text-sm font-semibold text-ink">
            Recent activity
          </h2>
          <Link to="/activity" className="text-xs font-medium text-accent-600 hover:text-accent-700">
            View all
          </Link>
        </div>
      ) : null}

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="flex items-center gap-3">
              <div className="skeleton h-7 w-7 rounded-full" />
              <div className="flex-1">
                <div className="skeleton h-3 w-2/3" />
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState compact icon={Activity} title="No activity yet" description="Project and task changes are recorded here." />
      ) : (
        <ul className="space-y-3">
          {items.map((item) => {
            const Icon = ICONS[ACTIVITY_ICON[item.action]] || Pencil;
            return (
              <li key={item.id} className="flex items-start gap-3">
                <span
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                    TONES[item.action] || 'bg-slate-100 text-slate-500'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm leading-5 text-ink">{item.description}</p>
                  <p className="text-2xs text-muted">{relativeTime(item.createdAt)}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
