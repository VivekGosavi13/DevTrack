import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Archive, ArchiveRestore, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';

import { ProjectStatusBadge } from '../common/Badge.jsx';
import { useClickOutside } from '../../hooks/useClickOutside.js';
import { formatShortDate } from '../../utils/format.js';

export default function ProjectCard({ project, onEdit, onArchive, onRestore, onDelete }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useClickOutside(() => setMenuOpen(false), menuOpen);

  const archived = project.status === 'Archived';

  return (
    <article className="card group flex flex-col p-4 transition-colors hover:border-slate-300">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: project.color }} aria-hidden="true" />
          <Link to={`/projects/${project.id}`} className="truncate text-sm font-semibold text-ink hover:text-accent-600">
            {project.name}
          </Link>
        </div>

        <div ref={menuRef} className="relative shrink-0">
          <button
            type="button"
            onClick={() => setMenuOpen((value) => !value)}
            className="rounded-md p-1 text-muted opacity-0 transition-opacity hover:bg-canvas hover:text-ink focus-visible:opacity-100 group-hover:opacity-100"
            aria-label={`Actions for ${project.name}`}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>

          {menuOpen ? (
            <div role="menu" className="absolute right-0 top-8 z-30 w-44 overflow-hidden rounded-md border border-line bg-surface p-1 shadow-pop">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onEdit(project);
                }}
                className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm hover:bg-canvas"
              >
                <Pencil className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                Edit
              </button>
              {archived ? (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onRestore(project);
                  }}
                  className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm hover:bg-canvas"
                >
                  <ArchiveRestore className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                  Restore
                </button>
              ) : (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onArchive(project);
                  }}
                  className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm hover:bg-canvas"
                >
                  <Archive className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                  Archive
                </button>
              )}
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onDelete(project);
                }}
                className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm text-danger hover:bg-danger-50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Delete
              </button>
            </div>
          ) : null}
        </div>
      </div>

      <p className="mt-1.5 line-clamp-2 min-h-[2.5rem] text-xs leading-5 text-muted">
        {project.description?.trim() || 'No description yet.'}
      </p>

      <div className="mt-3">
        <div className="flex items-center justify-between text-2xs text-muted">
          <span>Progress</span>
          <span className="font-medium tabular-nums text-ink">{project.progress}%</span>
        </div>
        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full" style={{ width: `${project.progress}%`, backgroundColor: project.color }} />
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3">
        <div className="min-w-0">
          <p className="text-2xs text-muted">
            {project.completedTaskCount}/{project.taskCount} tasks
          </p>
          <p className="mt-0.5 text-2xs text-muted">{project.dueDate ? `Target ${formatShortDate(project.dueDate)}` : 'No target date'}</p>
        </div>
        <ProjectStatusBadge status={project.status} />
      </div>
    </article>
  );
}
