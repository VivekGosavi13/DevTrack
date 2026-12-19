import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, Menu } from 'lucide-react';

import GlobalSearch from './GlobalSearch.jsx';
import UserMenu from './UserMenu.jsx';
import CreateMenu from './CreateMenu.jsx';

const SECTION_LABELS = {
  '': 'Overview',
  projects: 'My Projects',
  tasks: 'My Tasks',
  kanban: 'Kanban Board',
  activity: 'Activity',
  settings: 'Settings',
};

function useBreadcrumb() {
  const { pathname } = useLocation();
  const segments = pathname.split('/').filter(Boolean);
  const section = SECTION_LABELS[segments[0] ?? ''] || 'Page';
  const detail = segments.length > 1 ? 'Details' : null;
  return { section, detail };
}

export default function Header({ onOpenSidebar }) {
  const { section, detail } = useBreadcrumb();

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-surface/95 backdrop-blur">
      <div className="flex h-14 items-center gap-3 px-4 sm:px-6">
        <button
          type="button"
          onClick={onOpenSidebar}
          className="rounded-md p-1.5 text-muted hover:bg-canvas hover:text-ink lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </button>

        <nav aria-label="Breadcrumb" className="hidden items-center gap-1.5 text-sm md:flex">
          <Link to="/" className="text-muted transition-colors hover:text-ink">
            DevTrack
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          <span className="font-medium text-ink">{section}</span>
          {detail ? (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              <span className="text-muted">{detail}</span>
            </>
          ) : null}
        </nav>

        <div className="ml-auto flex flex-1 items-center justify-end gap-2 sm:flex-none">
          <div className="hidden flex-1 sm:block sm:w-72">
            <GlobalSearch />
          </div>
          <CreateMenu />
          <UserMenu />
        </div>
      </div>

      <div className="border-t border-line px-4 py-2 sm:hidden">
        <GlobalSearch />
      </div>
    </header>
  );
}
