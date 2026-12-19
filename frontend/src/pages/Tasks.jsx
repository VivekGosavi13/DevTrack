import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, ListChecks, Plus, Search, X } from 'lucide-react';
import toast from 'react-hot-toast';

import PageHeading from '../components/common/PageHeading.jsx';
import Button from '../components/common/Button.jsx';
import Input from '../components/common/Input.jsx';
import Select from '../components/common/Select.jsx';
import Pagination from '../components/common/Pagination.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import ErrorState from '../components/common/ErrorState.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import TaskList from '../components/tasks/TaskList.jsx';
import TaskDetailModal from '../components/tasks/TaskDetailModal.jsx';
import TaskFormModal from '../components/tasks/TaskFormModal.jsx';
import { SORT_OPTIONS_TASKS, TASK_PRIORITIES, TASK_STATUSES } from '../utils/constants.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { useUI } from '../context/UIContext.jsx';
import * as taskService from '../services/task.service.js';
import * as projectService from '../services/project.service.js';

const EMPTY_FILTERS = { search: '', project: '', status: '', priority: '', overdue: false, sort: '-createdAt' };

export default function Tasks() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { dataVersion, notifyDataChanged, openTaskForm } = useUI();

  const [filters, setFilters] = useState({
    ...EMPTY_FILTERS,
    search: searchParams.get('search') || '',
    status: searchParams.get('status') || '',
    priority: searchParams.get('priority') || '',
    project: searchParams.get('project') || '',
    overdue: searchParams.get('overdue') === 'true',
    sort: searchParams.get('sort') || '-createdAt',
  });

  const [page, setPage] = useState(1);
  const [tasks, setTasks] = useState([]);
  const [meta, setMeta] = useState(null);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [detail, setDetail] = useState(null);
  const [detailBusy, setDetailBusy] = useState(false);
  const [editing, setEditing] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState({ open: false, task: null, busy: false });

  const debouncedSearch = useDebounce(filters.search, 300);

  useEffect(() => {
    projectService.listProjectOptions().then(setProjects).catch(() => setProjects([]));
  }, [dataVersion]);

  useEffect(() => {
    const next = {};
    if (debouncedSearch.trim()) next.search = debouncedSearch.trim();
    if (filters.status) next.status = filters.status;
    if (filters.priority) next.priority = filters.priority;
    if (filters.project) next.project = filters.project;
    if (filters.overdue) next.overdue = 'true';
    if (filters.sort !== '-createdAt') next.sort = filters.sort;
    setSearchParams(next, { replace: true });
  }, [debouncedSearch, filters.status, filters.priority, filters.project, filters.overdue, filters.sort, setSearchParams]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await taskService.listTasks({
        search: debouncedSearch.trim() || undefined,
        status: filters.status || undefined,
        priority: filters.priority || undefined,
        project: filters.project || undefined,
        overdue: filters.overdue ? 'true' : undefined,
        sort: filters.sort,
        page,
        limit: 15,
      });
      setTasks(result.items);
      setMeta(result.meta);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, filters.status, filters.priority, filters.project, filters.overdue, filters.sort, page]);

  useEffect(() => {
    load();
  }, [load, dataVersion]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, filters.status, filters.priority, filters.project, filters.overdue, filters.sort]);

  // Deep link from global search: /tasks?task=<id>
  useEffect(() => {
    const taskId = searchParams.get('task');
    if (!taskId) return;
    taskService
      .getTask(taskId)
      .then(setDetail)
      .catch((err) => toast.error(err.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateFilter = (field) => (event) => {
    const value = field === 'overdue' ? event.target.checked : event.target.value;
    setFilters((current) => ({ ...current, [field]: value }));
  };

  const resetFilters = () => setFilters(EMPTY_FILTERS);

  const changeStatus = async (task, status) => {
    if (!status || status === task.status) return;
    setDetailBusy(true);
    try {
      const updated = await taskService.updateTaskStatus(task.id, status);
      setDetail(updated);
      setTasks((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      toast.success(`Moved to ${status}`);
      notifyDataChanged();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDetailBusy(false);
    }
  };

  const confirmDelete = async () => {
    setDeleting((current) => ({ ...current, busy: true }));
    try {
      await taskService.deleteTask(deleting.task.id);
      toast.success('Task deleted');
      setDeleting({ open: false, task: null, busy: false });
      setDetail(null);
      await load();
      notifyDataChanged();
    } catch (err) {
      toast.error(err.message);
      setDeleting((current) => ({ ...current, busy: false }));
    }
  };

  const activeFilterCount =
    Number(Boolean(filters.search.trim())) +
    Number(Boolean(filters.status)) +
    Number(Boolean(filters.priority)) +
    Number(Boolean(filters.project)) +
    Number(filters.overdue);

  const hasAnyTask = !loading && !error && tasks.length === 0 && activeFilterCount === 0;

  return (
    <div>
      <PageHeading
        title="My Tasks"
        subtitle="Every task across your projects, filtered the way you want it."
        actions={
          <Button icon={Plus} onClick={() => openTaskForm()}>
            New task
          </Button>
        }
      />

      <div className="card mb-4 p-3">
        <div className="grid gap-2 lg:grid-cols-12">
          <div className="relative lg:col-span-4">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <Input
              value={filters.search}
              onChange={updateFilter('search')}
              placeholder="Search tasks and tags"
              aria-label="Search tasks"
              className="[&_input]:pl-8"
            />
          </div>

          <Select
            aria-label="Filter by project"
            value={filters.project}
            onChange={updateFilter('project')}
            options={[{ value: '', label: 'All projects' }, ...projects.map((project) => ({ value: project.id, label: project.name }))]}
            className="lg:col-span-3"
          />

          <Select
            aria-label="Filter by status"
            value={filters.status}
            onChange={updateFilter('status')}
            options={[{ value: '', label: 'All statuses' }, ...TASK_STATUSES.map((status) => ({ value: status, label: status }))]}
            className="lg:col-span-2"
          />

          <Select
            aria-label="Filter by priority"
            value={filters.priority}
            onChange={updateFilter('priority')}
            options={[{ value: '', label: 'All priorities' }, ...TASK_PRIORITIES.map((priority) => ({ value: priority, label: priority }))]}
            className="lg:col-span-2"
          />

          <Select
            aria-label="Sort tasks"
            value={filters.sort}
            onChange={updateFilter('sort')}
            options={SORT_OPTIONS_TASKS}
            className="lg:col-span-1 lg:min-w-[9rem]"
          />
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-3 border-t border-line pt-2">
          <label className="flex items-center gap-2 text-xs text-muted">
            <input
              type="checkbox"
              checked={filters.overdue}
              onChange={updateFilter('overdue')}
              className="h-3.5 w-3.5 rounded border-line text-accent focus:ring-accent"
            />
            Overdue only
          </label>

          <span className="flex items-center gap-1 text-2xs text-muted">
            <Filter className="h-3 w-3" aria-hidden="true" />
            {activeFilterCount} active filter{activeFilterCount === 1 ? '' : 's'}
          </span>

          {activeFilterCount > 0 ? (
            <button type="button" onClick={resetFilters} className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-accent-600 hover:text-accent-700">
              <X className="h-3 w-3" aria-hidden="true" />
              Reset filters
            </button>
          ) : null}
        </div>
      </div>

      {error ? (
        <ErrorState message={error.message} onRetry={load} />
      ) : (
        <>
          <TaskList
            tasks={tasks}
            loading={loading}
            onOpen={setDetail}
            onEdit={(task) => {
              setEditing(task);
              setFormOpen(true);
            }}
            onDelete={(task) => setDeleting({ open: true, task, busy: false })}
            emptyState={
              hasAnyTask ? (
                <EmptyState
                  icon={ListChecks}
                  title="No tasks yet"
                  description="Tasks belong to a project. Create one and it will show up here."
                  action={
                    <Button icon={Plus} onClick={() => openTaskForm()}>
                      Create your first task
                    </Button>
                  }
                />
              ) : (
                <EmptyState
                  icon={Filter}
                  title="No tasks match these filters"
                  description="Clear one or two filters to widen the search."
                  action={
                    <Button variant="secondary" onClick={resetFilters}>
                      Reset filters
                    </Button>
                  }
                />
              )
            }
          />

          <div className="mt-3">
            <Pagination meta={meta} onPageChange={setPage} itemLabel="tasks" />
          </div>
        </>
      )}

      <TaskDetailModal
        open={Boolean(detail)}
        task={detail}
        busy={detailBusy}
        onClose={() => setDetail(null)}
        onEdit={(task) => {
          setDetail(null);
          setEditing(task);
          setFormOpen(true);
        }}
        onDelete={(task) => setDeleting({ open: true, task, busy: false })}
        onStatusChange={changeStatus}
      />

      <TaskFormModal
        open={formOpen}
        task={editing}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        onSaved={async () => {
          await load();
          notifyDataChanged();
        }}
      />

      <ConfirmDialog
        open={deleting.open}
        onClose={() => setDeleting({ open: false, task: null, busy: false })}
        onConfirm={confirmDelete}
        title="Delete task?"
        message={`"${deleting.task?.title || ''}" will be permanently deleted. This cannot be undone.`}
        confirmLabel="Delete task"
        loading={deleting.busy}
      />
    </div>
  );
}
