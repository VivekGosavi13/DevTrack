import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LogOut, Settings, User } from 'lucide-react';

import { useAuth } from '../../context/AuthContext.jsx';
import { useClickOutside } from '../../hooks/useClickOutside.js';
import { initials } from '../../utils/format.js';

export default function UserMenu() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useClickOutside(() => setOpen(false), open);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex items-center gap-2 rounded-md border border-line bg-surface p-1 pr-2 transition-colors hover:bg-canvas"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent-50 text-2xs font-semibold text-accent-600">
          {initials(user?.name || 'DT')}
        </span>
        <span className="hidden max-w-[7rem] truncate text-xs font-medium text-ink sm:block">{user?.name?.split(' ')[0]}</span>
      </button>

      {open ? (
        <div role="menu" className="absolute right-0 top-11 z-40 w-60 overflow-hidden rounded-lg border border-line bg-surface shadow-pop">
          <div className="border-b border-line px-3 py-2.5">
            <p className="truncate text-sm font-medium text-ink">{user?.name}</p>
            <p className="truncate text-xs text-muted">{user?.email}</p>
          </div>
          <div className="p-1">
            <Link
              to="/settings"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-ink hover:bg-canvas"
              role="menuitem"
            >
              <User className="h-4 w-4 text-muted" aria-hidden="true" />
              Profile
            </Link>
            <Link
              to="/settings"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-ink hover:bg-canvas"
              role="menuitem"
            >
              <Settings className="h-4 w-4 text-muted" aria-hidden="true" />
              Account settings
            </Link>
            <button
              type="button"
              onClick={logout}
              className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-danger hover:bg-danger-50"
              role="menuitem"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign out
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
