import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FolderKanban, Loader2, ListChecks, Search } from 'lucide-react';

import { useDebounce } from '../../hooks/useDebounce.js';
import { useClickOutside } from '../../hooks/useClickOutside.js';
import * as searchService from '../../services/search.service.js';
import { PriorityBadge } from '../common/Badge.jsx';

export default function GlobalSearch() {
  const navigate = useNavigate();
  const [term, setTerm] = useState('');
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState({ projects: [], tasks: [] });
  const debounced = useDebounce(term.trim(), 250);
  const inputRef = useRef(null);

  const close = () => setOpen(false);
  const containerRef = useClickOutside(close, open);

  useEffect(() => {
    const handler = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  useEffect(() => {
    if (debounced.length < 2) {
      setResults({ projects: [], tasks: [] });
      setLoading(false);
      return undefined;
    }

    let cancelled = false;
    setLoading(true);

    searchService
      .search(debounced)
      .then((data) => {
        if (!cancelled) setResults({ projects: data.projects, tasks: data.tasks });
      })
      .catch(() => {
        if (!cancelled) setResults({ projects: [], tasks: [] });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [debounced]);

  const submit = (event) => {
    event?.preventDefault?.();
    const value = term.trim();
    if (!value) return;
    setOpen(false);
    navigate(`/tasks?search=${encodeURIComponent(value)}`);
  };

  const goToProject = (id) => {
    setOpen(false);
    setTerm('');
    navigate(`/projects/${id}`);
  };

  const goToTask = (id) => {
    setOpen(false);
    setTerm('');
    navigate(`/tasks?task=${id}`);
  };

  const hasResults = results.projects.length > 0 || results.tasks.length > 0;
  const showPanel = open && term.trim().length > 0;

  return (
    <div ref={containerRef} className="relative w-full max-w-sm">
      <form onSubmit={submit} role="search">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            ref={inputRef}
            value={term}
            onChange={(event) => {
              setTerm(event.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            placeholder="Search projects and tasks"
            aria-label="Search projects and tasks"
            className="h-9 w-full rounded-md border border-line bg-canvas/60 pl-8 pr-14 text-sm text-ink placeholder:text-slate-400 transition-colors hover:border-slate-300 focus:border-accent focus:bg-surface"
          />
          <kbd className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 rounded border border-line bg-surface px-1.5 py-0.5 text-2xs text-muted sm:block">
            Ctrl K
          </kbd>
        </div>
      </form>

      {showPanel ? (
        <div className="absolute left-0 right-0 top-11 z-40 overflow-hidden rounded-lg border border-line bg-surface shadow-pop">
          {loading ? (
            <div className="flex items-center gap-2 px-3 py-3 text-xs text-muted">
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              Searching...
            </div>
          ) : hasResults ? (
            <div className="max-h-80 overflow-y-auto py-1">
              {results.projects.length ? (
                <div className="px-1 pb-1">
                  <p className="px-2 py-1 text-2xs font-semibold uppercase tracking-wider text-muted">Projects</p>
                  {results.projects.map((project) => (
                    <button
                      key={project.id}
                      type="button"
                      onClick={() => goToProject(project.id)}
                      className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-canvas"
                    >
                      <FolderKanban className="h-3.5 w-3.5" style={{ color: project.color }} aria-hidden="true" />
                      <span className="truncate text-ink">{project.name}</span>
                      <span className="ml-auto text-2xs text-muted">{project.status}</span>
                    </button>
                  ))}
                </div>
              ) : null}

              {results.tasks.length ? (
                <div className="border-t border-line px-1 pt-1">
                  <p className="px-2 py-1 text-2xs font-semibold uppercase tracking-wider text-muted">Tasks</p>
                  {results.tasks.map((task) => (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => goToTask(task.id)}
                      className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-canvas"
                    >
                      <ListChecks className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                      <span className="truncate text-ink">{task.title}</span>
                      <span className="ml-auto shrink-0">
                        <PriorityBadge priority={task.priority} />
                      </span>
                    </button>
                  ))}
                </div>
              ) : null}

              <button
                type="button"
                onClick={submit}
                className="mt-1 w-full border-t border-line px-3 py-2 text-left text-xs text-accent-600 hover:bg-canvas"
              >
                See all results for "{term.trim()}"
              </button>
            </div>
          ) : (
            <p className="px-3 py-3 text-xs text-muted">
              {debounced.length < 2 ? 'Type at least 2 characters' : `No matches for "${term.trim()}"`}
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}
