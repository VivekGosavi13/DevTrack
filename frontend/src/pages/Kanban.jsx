import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { Columns3, Plus, RotateCw } from 'lucide-react';
import toast from 'react-hot-toast';

import PageHeading from '../components/common/PageHeading.jsx';
import Button from '../components/common/Button.jsx';
import Select from '../components/common/Select.jsx';
import ErrorState from '../components/common/ErrorState.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import TaskDetailModal from '../components/tasks/TaskDetailModal.jsx';
import TaskFormModal from '../components/tasks/TaskFormModal.jsx';
import KanbanColumn from '../components/kanban/KanbanColumn.jsx';
import { KanbanCardBody } from '../components/kanban/KanbanCard.jsx';
import { TASK_PRIORITIES, TASK_STATUSES } from '../utils/constants.js';
import { useUI } from '../context/UIContext.jsx';
import * as taskService from '../services/task.service.js';
import * as projectService from '../services/project.service.js';

const emptyColumns = () => Object.fromEntries(TASK_STATUSES.map((status) => [status, []]));

function groupTasks(tasks) {
  const columns = emptyColumns();
  for (const task of tasks) {
    if (columns[task.status]) columns[task.status].push(task);
  }
  return columns;
}

export default function Kanban() {
  const { dataVersion, notifyDataChanged } = useUI();

  const [columns, setColumns] = useState(emptyColumns);
  const [projects, setProjects] = useState([]);
  const [filters, setFilters] = useState({ project: '', priority: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTask, setActiveTask] = useState(null);
  const [savingIds, setSavingIds] = useState([]);

  const [detail, setDetail] = useState(null);
  const [detailBusy, setDetailBusy] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [taskDefaults, setTaskDefaults] = useState(null);

  const columnsRef = useRef(columns);
  const snapshotRef = useRef(null);
  const originStatusRef = useRef(null);

  const updateColumns = useCallback((next) => {
    const value = typeof next === 'function' ? next(columnsRef.current) : next;
    columnsRef.current = value;
    setColumns(value);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await taskService.listTasks({
        project: filters.project || undefined,
        priority: filters.priority || undefined,
        sort: 'dueDate',
        limit: 100,
      });
      updateColumns(groupTasks(result.items));
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [filters.project, filters.priority, updateColumns]);

  useEffect(() => {
    load();
  }, [load, dataVersion]);

  useEffect(() => {
    projectService.listProjectOptions().then(setProjects).catch(() => setProjects([]));
  }, [dataVersion]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const findContainer = useCallback((id) => {
    if (TASK_STATUSES.includes(id)) return id;
    return TASK_STATUSES.find((status) => columnsRef.current[status].some((task) => task.id === id)) || null;
  }, []);

  const handleDragStart = ({ active }) => {
    snapshotRef.current = Object.fromEntries(TASK_STATUSES.map((status) => [status, [...columnsRef.current[status]]]));
    const container = findContainer(active.id);
    originStatusRef.current = container;
    const task = container ? columnsRef.current[container].find((item) => item.id === active.id) : null;
    setActiveTask(task || null);
  };

  const handleDragOver = ({ active, over }) => {
    if (!over) return;
    const activeContainer = findContainer(active.id);
    const overContainer = findContainer(over.id);
    if (!activeContainer || !overContainer || activeContainer === overContainer) return;

    updateColumns((current) => {
      const activeItems = current[activeContainer];
      const overItems = current[overContainer];
      const activeIndex = activeItems.findIndex((task) => task.id === active.id);
      if (activeIndex === -1) return current;

      const overIndex = overItems.findIndex((task) => task.id === over.id);
      const insertAt = overIndex >= 0 ? overIndex : overItems.length;
      const moved = { ...activeItems[activeIndex], status: overContainer };

      return {
        ...current,
        [activeContainer]: activeItems.filter((task) => task.id !== active.id),
        [overContainer]: [...overItems.slice(0, insertAt), moved, ...overItems.slice(insertAt)],
      };
    });
  };

  const persistStatus = async (taskId, targetStatus, previousSnapshot) => {
    setSavingIds((current) => [...current, taskId]);
    try {
      const updated = await taskService.updateTaskStatus(taskId, targetStatus);
      updateColumns((current) => ({
        ...current,
        [targetStatus]: current[targetStatus].map((task) => (task.id === taskId ? { ...task, ...updated } : task)),
      }));
      toast.success(`Moved to ${targetStatus}`);
      notifyDataChanged();
    } catch (err) {
      toast.error(`${err.message} - the card was moved back`);
      if (previousSnapshot) updateColumns(previousSnapshot);
      else load();
    } finally {
      setSavingIds((current) => current.filter((id) => id !== taskId));
    }
  };

  const handleDragEnd = ({ active, over }) => {
    setActiveTask(null);

    if (!over) {
      if (snapshotRef.current) updateColumns(snapshotRef.current);
      return;
    }

    const originStatus = originStatusRef.current;
    const finalContainer = findContainer(over.id) || findContainer(active.id);
    if (!finalContainer) return;

    // Same column: just reorder in the UI, no status change to save.
    if (originStatus === finalContainer) {
      const items = columnsRef.current[finalContainer];
      const oldIndex = items.findIndex((task) => task.id === active.id);
      const newIndex = items.findIndex((task) => task.id === over.id);
      if (oldIndex !== newIndex && newIndex !== -1 && oldIndex !== -1) {
        updateColumns((current) => ({ ...current, [finalContainer]: arrayMove(current[finalContainer], oldIndex, newIndex) }));
      }
      return;
    }

    // Crossed columns during dragOver, so the card already sits in the new
    // column: persist that status change now.
    const snapshot = snapshotRef.current;
    persistStatus(active.id, finalContainer, snapshot);
  };

  const openTaskForm = (status) => {
    setEditingTask(null);
    setTaskDefaults({ status, project: filters.project || undefined });
    setFormOpen(true);
  };

  const changeStatus = async (task, status) => {
    if (!status || status === task.status) return;
    setDetailBusy(true);
    try {
      const updated = await taskService.updateTaskStatus(task.id, status);
      setDetail(updated);
      await load();
      toast.success(`Moved to ${status}`);
      notifyDataChanged();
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
      await load();
      notifyDataChanged();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const totalTasks = useMemo(() => TASK_STATUSES.reduce((sum, status) => sum + columns[status].length, 0), [columns]);

  return (
    <div>
      <PageHeading
        title="Kanban Board"
        subtitle="Drag a card to another column and the status is saved to MongoDB straight away."
        actions={
          <Button icon={Plus} onClick={() => openTaskForm('To Do')}>
            New task
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <Select
          aria-label="Filter by project"
          value={filters.project}
          onChange={(event) => setFilters((current) => ({ ...current, project: event.target.value }))}
          options={[{ value: '', label: 'All projects' }, ...projects.map((project) => ({ value: project.id, label: project.name }))]}
          className="sm:w-56"
        />
        <Select
          aria-label="Filter by priority"
          value={filters.priority}
          onChange={(event) => setFilters((current) => ({ ...current, priority: event.target.value }))}
          options={[{ value: '', label: 'All priorities' }, ...TASK_PRIORITIES.map((priority) => ({ value: priority, label: priority }))]}
          className="sm:w-44"
        />
        <span className="text-xs text-muted">{loading ? 'Loading tasks...' : `${totalTasks} tasks on the board`}</span>
        <Button variant="ghost" size="sm" icon={RotateCw} className="sm:ml-auto" onClick={load}>
          Refresh
        </Button>
      </div>

      {error ? (
        <ErrorState message={error.message} onRetry={load} />
      ) : loading ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {TASK_STATUSES.map((status) => (
            <div key={status} className="rounded-lg border border-line bg-canvas/50 p-2">
              <div className="skeleton mb-2 h-4 w-24" />
              <div className="skeleton mb-2 h-16 w-full" />
              <div className="skeleton h-16 w-full" />
            </div>
          ))}
        </div>
      ) : totalTasks === 0 && !filters.project && !filters.priority ? (
        <EmptyState
          icon={Columns3}
          title="Nothing on the board yet"
          description="Create a task and it will appear in the To Do column, ready to drag."
          action={
            <Button icon={Plus} onClick={() => openTaskForm('To Do')}>
              Create your first task
            </Button>
          }
        />
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
          onDragCancel={() => {
            setActiveTask(null);
            if (snapshotRef.current) updateColumns(snapshotRef.current);
          }}
        >
          <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-3">
            {TASK_STATUSES.map((status) => (
              <KanbanColumn
                key={status}
                status={status}
                tasks={columns[status]}
                onAddTask={openTaskForm}
                onOpenTask={setDetail}
                accent={savingIds.length ? 'saving' : ''}
              />
            ))}
          </div>

          <DragOverlay dropAnimation={{ duration: 150, easing: 'cubic-bezier(0.18, 0.67, 0.6, 1.22)' }}>
            {activeTask ? (
              <div className="w-[17rem]">
                <KanbanCardBody task={activeTask} dragging />
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      )}

      <TaskDetailModal
        open={Boolean(detail)}
        task={detail}
        busy={detailBusy}
        onClose={() => setDetail(null)}
        onEdit={(task) => {
          setDetail(null);
          setEditingTask(task);
          setTaskDefaults(null);
          setFormOpen(true);
        }}
        onDelete={deleteTask}
        onStatusChange={changeStatus}
      />

      <TaskFormModal
        open={formOpen}
        task={editingTask}
        defaults={taskDefaults}
        onClose={() => {
          setFormOpen(false);
          setEditingTask(null);
          setTaskDefaults(null);
        }}
        onSaved={async () => {
          await load();
          notifyDataChanged();
        }}
      />
    </div>
  );
}
