import { useState } from 'react';
import { ChevronDown, FolderPlus, Plus, SquarePen } from 'lucide-react';

import { useUI } from '../../context/UIContext.jsx';
import { useClickOutside } from '../../hooks/useClickOutside.js';
import Button from '../common/Button.jsx';

export default function CreateMenu() {
  const [open, setOpen] = useState(false);
  const ref = useClickOutside(() => setOpen(false), open);
  const { openProjectForm, openTaskForm } = useUI();

  const choose = (action) => {
    setOpen(false);
    action();
  };

  return (
    <div ref={ref} className="relative">
      <Button onClick={() => setOpen((value) => !value)} aria-haspopup="menu" aria-expanded={open} icon={Plus}>
        Create
        <ChevronDown className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
      </Button>

      {open ? (
        <div role="menu" className="absolute right-0 top-11 z-40 w-52 overflow-hidden rounded-lg border border-line bg-surface p-1 shadow-pop">
          <button
            type="button"
            role="menuitem"
            onClick={() => choose(() => openProjectForm())}
            className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-ink hover:bg-canvas"
          >
            <FolderPlus className="h-4 w-4 text-muted" aria-hidden="true" />
            New project
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => choose(() => openTaskForm())}
            className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-ink hover:bg-canvas"
          >
            <SquarePen className="h-4 w-4 text-muted" aria-hidden="true" />
            New task
          </button>
        </div>
      ) : null}
    </div>
  );
}
