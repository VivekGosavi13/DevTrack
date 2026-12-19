import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Archive, ArchiveRestore, ArrowLeft, CalendarDays, Pencil, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

import Button from '../components/common/Button.jsx';
import Select from '../components/common/Select.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import ErrorState from '../components/common/ErrorState.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import ProjectFormModal from '../components/projects/ProjectFormModal.jsx';
import TaskList from '../components/tasks/TaskList.jsx';
import TaskDetailModal from '../components/tasks/TaskDetailModal.jsx';
import TaskFormModal from '../components/tasks/TaskFormModal.jsx';
import { ProjectStatusBadge } from '../components/common/Badge.jsx';
import { Skeleton } from '../components/common/Skeleton.jsx';
import { TASK_PRIORITIES, TASK_STATUSES } from '../utils/constants.js';
import { formatDate } from '../utils/format.js';
import { useUI } from '../context/UIContext.jsx';
import * as projectService from '../services/project.service.js';
import * as taskService from '../services/task.service.js';

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { dataVersion, notifyDataChanged } = useUI();

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [taskMeta, setTaskMeta] = useState(null);
  const [taskFilters, setTaskFilters] = useState({ status: '', priority: '' });
  const [loading, setLoading] = useState(true);
  const [tasksLoading, setTasksLoading] = useState(true);
  const [error, setError] = useState(null);

  const [formOpen, setFormOpen] = useState(false);
  const [taskFormOpen, setTaskFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailBusy, setDetailBusy] = useState(false);
  const [confirm, setConfirm] = useState({ open: false, action: null, busy: false });

  const loadProject = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setProject(await projectService.getProject(id));
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  const loadTasks = useCallback(async () => {
    setTasksLoading(true);
    try {
      const result = await taskService.listTasks({
        project: id,
        status: taskFilters.status || undefined,
        priority: taskFilters.priority || undefined,
        sort: 'dueDate',
        limit: 50,
      });
      setTasks(result.items);
      setTaskMeta(result.meta);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setTasksLoading(false);
    }
  }, [id, taskFilters.status, taskFilters.priority]);

  useEffect(() => {
    loadProject();
  }, [loadProject, dataVersion]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks, dataVersion]);

  const refresh = async () => {
    await Promise.all([loadProject(), loadTasks()]);
    notifyDataChanged();
  };

  const runConfirm = async () => {
    setConfirm((current) => ({ ...current, busy: true }));
    try {
      if (confirm.action === 'delete') {
        const result = await projectService.deleteProject(id);
        toast.success(`Project deleted${result.deletedTaskCount ? ` with ${result.deletedTaskCount} tasks` : ''}`);
        navigate('/projects', { replace: true });
        notifyDataChanged();
        return;
      }
      if (confirm.action === 'archive') {
        await projectService.archiveProject(id);
        toast.success('Project archived');
      }
      if (confirm.action === 'restore') {
        await projectService.restoreProject(id);
        toast.success('Project restored');
      }
      setConfirm({ open: false, action: null, busy: false });
      await refresh();
    } catch (err) {
      toast.error(err.message);
      setConfirm((current) => ({ ...current, busy: false }));
    }
  };

  const changeStatus = async (task, status) => {
    if (!status || status === task.status) return;
    setDetailBusy(true);
    try {
      const updated = await taskService.updateTaskStatus(task.id, status);
      setDetail(updated);
      await refresh();
      toast.success(`Moved to ${status}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDetailBusy(false);
    }
  };

  const deleteTask = async (task) => {
    try {
      await taskService.deleteTask(task.id);
      toast.success('Task deleted');
      setDetail(null);
      await refresh();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (error) {
    return (
      <div>
        <Link to="/projects" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to projects
        </Link>
        <ErrorState message={error.status === 404 ? 'This project does not exist or you do not have access to it.' : error.message} onRetry={loadProject} />
      </div>
    );
  }

  if (loading || !project) {
    return (
      <div>
        <Skeleton className="h-4 w-32" />
        <Skeleton className="mt-4 h-8 w-1/2" />
        <Skeleton className="mt-3 h-3 w-2/3" />
        <div className="mt-6 grid gap-3 sm:grid-cols-4">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="card p-4">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="mt-3 h-5 w-10" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const archived = project.status === 'Archived';

  return (
    <div>
      <Link to="/projects" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to projects
      </Link>

      <div className="card p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="h-3 w-3 rounded-full" style={{ backgroundColor: project.color }} aria-hidden="true" />
              <h1 className="text-xl font-semibold tracking-tight text-ink">{project.name}</h1>
              <ProjectStatusBadge status={project.status} />
            </div>
            <p className="mt-1.5 max-w-2xl text-sm leading-6 text-muted">
              {project.description?.trim() || 'No description yet.'}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                Created {formatDate(project.createdAt)}
              </span>
              <span>Target {project.dueDate ? formatDate(project.dueDate) : 'not set'}</span>
              <span>Start {project.startDate ? formatDate(project.startDate) : 'not set'}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" icon={Pencil} onClick={() => setFormOpen(true)}>
              Edit
            </Button>
            {archived ? (
              <Button variant="secondary" size="sm" icon={ArchiveRestore} onClick={() => setConfirm({ open: true, action: 'restore', busy: false })}>
                Restore
              </Button>
            ) : (
              <Button variant="secondary" size="sm" icon={Archive} onClick={() => setConfirm({ open: true, action: 'archive', busy: false })}>
                Archive
              </Button>
            )}
            <Button variant="ghost" size="sm" icon={Trash2} className="text-danger hover:bg-danger-50" onClick={() => setConfirm({ open: true, action: 'delete', busy: false })}>
              Delete
            </Button>
          </div>
        </div>

        <div className="mt-5 border-t border-line pt-4">
          <div className="flex items-center justify-between text-xs text-muted">
            <span>Overall progress</span>
            <span className="font-medium text-ink">{project.progress}% complete</span>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full" style={{ width: `${project.progress}%`, backgroundColor: project.color }} />
          </div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Total tasks', value: project.taskCount },
          { label: 'Completed', value: project.completedTaskCount },
          { label: 'Pending', value: project.counts.pending + project.counts.inProgress + project.counts.inReview },
          { label: 'Overdue', value: project.counts.overdue, danger: project.counts.overdue > 0 },
        ].map(({ label, value, danger }) => (
          <div key={label} className="card p-3.5">
            <p className="text-xs text-muted">{label}</p>
            <p className={`mt-1 text-xl font-semibold ${danger ? 'text-danger' : 'text-ink'}`}>{value}</p>
          </div>
        ))}
      </div>

      <div className="mt-6">
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-ink">Tasks in this project</h2>
            <p className="text-xs text-muted">{taskMeta ? `${taskMeta.total} task${taskMeta.total === 1 ? '' : 's'}` : ' '}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select
              aria-label="Filter by status"
              value={taskFilters.status}
              onChange={(event) => setTaskFilters((current) => ({ ...current, status: event.target.value }))}
              options={[{ value: '', label: 'All statuses' }, ...TASK_STATUSES.map((status) => ({ value: status, label: status }))]}
              className="w-36"
            />
            <Select
              aria-label="Filter by priority"
              value={taskFilters.priority}
              onChange={(event) => setTaskFilters((current) => ({ ...current, priority: event.target.value }))}
              options={[{ value: '', label: 'All priorities' }, ...TASK_PRIORITIES.map((priority) => ({ value: priority, label: priority }))]}
              className="w-36"
            />
            <Button
              size="sm"
              icon={Plus}
              onClick={() => {
                setEditingTask(null);
                setTaskFormOpen(true);
              }}
            >
              Add task
            </Button>
          </div>
        </div>

        <TaskList
          tasks={tasks}
          loading={tasksLoading}
          showProject={false}
          onOpen={setDetail}
          onEdit={(task) => {
            setEditingTask(task);
            setTaskFormOpen(true);
          }}
          onDelete={deleteTask}
          emptyState={
            <EmptyState
              icon={Plus}
              title="No tasks in this project yet"
              description="Break the work into tasks so progress starts counting."
              action={
                <Button
                  icon={Plus}
                  onClick={() => {
                    setEditingTask(null);
                    setTaskFormOpen(true);
                  }}
                >
                  Add the first task
                </Button>
              }
            />
          }
        />
      </div>

      <ProjectFormModal open={formOpen} project={project} onClose={() => setFormOpen(false)} onSaved={refresh} />

      <TaskFormModal
        open={taskFormOpen}
        task={editingTask}
        defaults={{ project: project.id }}
        onClose={() => {
          setTaskFormOpen(false);
          setEditingTask(null);
        }}
        onSaved={refresh}
      />

      <TaskDetailModal
        open={Boolean(detail)}
        task={detail}
        busy={detailBusy}
        onClose={() => setDetail(null)}
        onEdit={(task) => {
          setDetail(null);
          setEditingTask(task);
          setTaskFormOpen(true);
        }}
        onDelete={(task) => deleteTask(task)}
        onStatusChange={changeStatus}
      />

      <ConfirmDialog
        open={confirm.open}
        onClose={() => setConfirm({ open: false, action: null, busy: false })}
        onConfirm={runConfirm}
        title={confirm.action === 'delete' ? 'Delete project?' : confirm.action === 'archive' ? 'Archive project?' : 'Restore project?'}
        message={
          confirm.action === 'delete'
            ? `"${project.name}" and all ${project.taskCount} of its tasks will be permanently deleted. This cannot be undone.`
            : confirm.action === 'archive'
              ? `"${project.name}" will be hidden from the active list. You can restore it later.`
              : `"${project.name}" will be moved back to Active.`
        }
        confirmLabel={confirm.action === 'delete' ? 'Delete project' : confirm.action === 'archive' ? 'Archive' : 'Restore'}
        variant={confirm.action === 'delete' ? 'danger' : 'primary'}
        loading={confirm.busy}
      />
    </div>
  );
}
