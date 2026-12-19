import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FolderKanban, FolderPlus, Search } from 'lucide-react';
import toast from 'react-hot-toast';

import PageHeading from '../components/common/PageHeading.jsx';
import Button from '../components/common/Button.jsx';
import Input from '../components/common/Input.jsx';
import Select from '../components/common/Select.jsx';
import Pagination from '../components/common/Pagination.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import ErrorState from '../components/common/ErrorState.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import ProjectCard from '../components/projects/ProjectCard.jsx';
import ProjectFormModal from '../components/projects/ProjectFormModal.jsx';
import { Skeleton } from '../components/common/Skeleton.jsx';
import { PROJECT_STATUSES, SORT_OPTIONS_PROJECTS } from '../utils/constants.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { useUI } from '../context/UIContext.jsx';
import * as projectService from '../services/project.service.js';

export default function Projects() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { dataVersion, notifyDataChanged, openProjectForm } = useUI();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [status, setStatus] = useState(searchParams.get('status') || '');
  const [sort, setSort] = useState('-createdAt');
  const [page, setPage] = useState(1);

  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [editing, setEditing] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [confirm, setConfirm] = useState({ open: false, project: null, action: null, busy: false });

  const debouncedSearch = useDebounce(search, 300);

  // Keep filters in the URL so dashboard links and refresh both work.
  useEffect(() => {
    const next = {};
    if (debouncedSearch.trim()) next.search = debouncedSearch.trim();
    if (status) next.status = status;
    setSearchParams(next, { replace: true });
  }, [debouncedSearch, status, setSearchParams]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await projectService.listProjects({
        search: debouncedSearch.trim() || undefined,
        status: status || undefined,
        includeArchived: status === 'Archived' ? 'true' : undefined,
        sort,
        page,
        limit: 12,
      });
      setItems(result.items);
      setMeta(result.meta);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, status, sort, page]);

  useEffect(() => {
    load();
  }, [load, dataVersion]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, status, sort]);

  const statusOptions = useMemo(
    () => [{ value: '', label: 'All statuses' }, ...PROJECT_STATUSES.map((value) => ({ value, label: value }))],
    []
  );

  const runAction = async () => {
    const { project, action } = confirm;
    if (!project || !action) return;

    setConfirm((current) => ({ ...current, busy: true }));
    try {
      if (action === 'delete') {
        const result = await projectService.deleteProject(project.id);
        toast.success(`Project deleted${result.deletedTaskCount ? ` with ${result.deletedTaskCount} tasks` : ''}`);
      }
      if (action === 'archive') {
        await projectService.archiveProject(project.id);
        toast.success('Project archived');
      }
      if (action === 'restore') {
        await projectService.restoreProject(project.id);
        toast.success('Project restored');
      }
      setConfirm({ open: false, project: null, action: null, busy: false });
      await load();
      notifyDataChanged();
    } catch (err) {
      toast.error(err.message);
      setConfirm((current) => ({ ...current, busy: false }));
    }
  };

  const askConfirm = (project, action) => {
    const copy = {
      delete: {
        title: 'Delete project?',
        message: `"${project.name}" and all of its tasks will be permanently deleted. This cannot be undone.`,
        confirmLabel: 'Delete project',
      },
      archive: {
        title: 'Archive project?',
        message: `"${project.name}" will be hidden from the active list. You can restore it later from the Archived filter.`,
        confirmLabel: 'Archive',
      },
      restore: {
        title: 'Restore project?',
        message: `"${project.name}" will be moved back to Active.`,
        confirmLabel: 'Restore',
      },
    }[action];

    setConfirm({ open: true, project, action, busy: false, ...copy });
  };

  const hasFilters = Boolean(search.trim() || status);

  return (
    <div>
      <PageHeading
        title="My Projects"
        subtitle="Everything you are building, with progress that comes from real tasks."
        actions={
          <Button
            icon={FolderPlus}
            onClick={() => {
              setEditing(null);
              openProjectForm();
            }}
          >
            New project
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search projects"
            aria-label="Search projects"
            className="[&_input]:pl-8"
          />
        </div>
        <Select value={status} onChange={(event) => setStatus(event.target.value)} options={statusOptions} aria-label="Filter by status" className="sm:w-44" />
        <Select
          value={sort}
          onChange={(event) => setSort(event.target.value)}
          options={SORT_OPTIONS_PROJECTS}
          aria-label="Sort projects"
          className="sm:w-52"
        />
        {hasFilters ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearch('');
              setStatus('');
            }}
          >
            Reset
          </Button>
        ) : null}
      </div>

      {error ? (
        <ErrorState message={error.message} onRetry={load} />
      ) : loading ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="card p-4">
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="mt-3 h-3 w-full" />
              <Skeleton className="mt-2 h-3 w-2/3" />
              <Skeleton className="mt-4 h-1.5 w-full" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title={hasFilters ? 'No projects match these filters' : 'No projects yet'}
          description={
            hasFilters
              ? 'Try a different search term or clear the status filter.'
              : 'Create your first project to start grouping tasks and tracking progress.'
          }
          action={
            hasFilters ? (
              <Button
                variant="secondary"
                onClick={() => {
                  setSearch('');
                  setStatus('');
                }}
              >
                Clear filters
              </Button>
            ) : (
              <Button icon={FolderPlus} onClick={() => openProjectForm()}>
                New project
              </Button>
            )
          }
        />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                onEdit={(item) => {
                  setEditing(item);
                  setFormOpen(true);
                }}
                onArchive={(item) => askConfirm(item, 'archive')}
                onRestore={(item) => askConfirm(item, 'restore')}
                onDelete={(item) => askConfirm(item, 'delete')}
              />
            ))}
          </div>
          <div className="mt-4">
            <Pagination meta={meta} onPageChange={setPage} itemLabel="projects" />
          </div>
        </>
      )}

      <ProjectFormModal
        open={formOpen}
        project={editing}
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
        open={confirm.open}
        onClose={() => setConfirm({ open: false, project: null, action: null, busy: false })}
        onConfirm={runAction}
        title={confirm.title}
        message={confirm.message}
        confirmLabel={confirm.confirmLabel}
        variant={confirm.action === 'delete' ? 'danger' : 'primary'}
        loading={confirm.busy}
      />
    </div>
  );
}
