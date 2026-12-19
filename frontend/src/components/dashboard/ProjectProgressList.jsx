import { Link } from 'react-router-dom';
import { ArrowRight, FolderKanban } from 'lucide-react';

import { ProjectStatusBadge } from '../common/Badge.jsx';
import EmptyState from '../common/EmptyState.jsx';

export default function ProjectProgressList({ projects = [], total = 0, loading = false }) {
  return (
    <section className="card flex flex-col p-5" aria-labelledby="progress-heading">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 id="progress-heading" className="text-sm font-semibold text-ink">
            Project progress
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            {total} active {total === 1 ? 'project' : 'projects'}
          </p>
        </div>
        <Link to="/projects" className="inline-flex items-center gap-1 text-xs font-medium text-accent-600 hover:text-accent-700">
          View all
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[0, 1, 2].map((index) => (
            <div key={index}>
              <div className="skeleton h-3 w-1/2" />
              <div className="skeleton mt-2 h-1.5 w-full" />
            </div>
          ))}
        </div>
      ) : projects.length === 0 ? (
        <EmptyState compact icon={FolderKanban} title="No projects yet" description="Create a project to track its progress here." />
      ) : (
        <ul className="space-y-4">
          {projects.map((project) => (
            <li key={project.id}>
              <Link to={`/projects/${project.id}`} className="group block">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: project.color }} aria-hidden="true" />
                    <span className="truncate text-sm font-medium text-ink group-hover:text-accent-600">{project.name}</span>
                  </div>
                  <span className="shrink-0 text-xs font-medium tabular-nums text-muted">{project.progress}%</span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${project.progress}%`, backgroundColor: project.color }}
                  />
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <p className="text-2xs text-muted">
                    {project.completedTaskCount} of {project.taskCount} tasks done
                  </p>
                  <ProjectStatusBadge status={project.status} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
