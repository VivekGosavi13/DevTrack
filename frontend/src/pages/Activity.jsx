import { useCallback, useEffect, useState } from 'react';
import { Activity as ActivityIcon, Archive, Check, FolderPlus, Pencil, RotateCcw, Trash2 } from 'lucide-react';

import PageHeading from '../components/common/PageHeading.jsx';
import Select from '../components/common/Select.jsx';
import Pagination from '../components/common/Pagination.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import ErrorState from '../components/common/ErrorState.jsx';
import { Skeleton } from '../components/common/Skeleton.jsx';
import { ACTIVITY_ICON } from '../utils/constants.js';
import { formatDateTime, relativeTime } from '../utils/format.js';
import { useUI } from '../context/UIContext.jsx';
import * as activityService from '../services/activity.service.js';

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

export default function Activity() {
  const { dataVersion } = useUI();
  const [entityType, setEntityType] = useState('');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await activityService.listActivity({ entityType: entityType || undefined, page, limit: 20 });
      setItems(result.items);
      setMeta(result.meta);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [entityType, page]);

  useEffect(() => {
    load();
  }, [load, dataVersion]);

  useEffect(() => {
    setPage(1);
  }, [entityType]);

  return (
    <div>
      <PageHeading
        title="Activity"
        subtitle="A running record of what changed in your workspace."
        actions={
          <Select
            aria-label="Filter activity"
            value={entityType}
            onChange={(event) => setEntityType(event.target.value)}
            options={[
              { value: '', label: 'Everything' },
              { value: 'project', label: 'Projects only' },
              { value: 'task', label: 'Tasks only' },
            ]}
            className="w-44"
          />
        }
      />

      {error ? (
        <ErrorState message={error.message} onRetry={load} />
      ) : loading ? (
        <div className="card divide-y divide-line">
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="flex items-center gap-3 p-4">
              <Skeleton className="h-8 w-8 rounded-full" />
              <div className="flex-1">
                <Skeleton className="h-3 w-2/3" />
                <Skeleton className="mt-2 h-2.5 w-24" />
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={ActivityIcon}
          title="No activity yet"
          description="Create a project or a task and the changes will be listed here with a timestamp."
        />
      ) : (
        <>
          <div className="card overflow-hidden">
            <ul className="divide-y divide-line">
              {items.map((item) => {
                const Icon = ICONS[ACTIVITY_ICON[item.action]] || Pencil;
                return (
                  <li key={item.id} className="flex items-start gap-3 p-4">
                    <span
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                        TONES[item.action] || 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm leading-5 text-ink">{item.description}</p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-2xs text-muted">
                        <span className="rounded border border-line bg-canvas px-1.5 py-0.5 font-medium uppercase tracking-wide">
                          {item.entityType}
                        </span>
                        <span title={formatDateTime(item.createdAt)}>{relativeTime(item.createdAt)}</span>
                        <span className="text-slate-400">·</span>
                        <span>{formatDateTime(item.createdAt)}</span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="mt-3">
            <Pagination meta={meta} onPageChange={setPage} itemLabel="events" />
          </div>
        </>
      )}
    </div>
  );
}
