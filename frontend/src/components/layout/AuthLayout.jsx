import { CheckCircle2 } from 'lucide-react';

import Brand from './Brand.jsx';

const POINTS = [
  'Every project, task and deadline in one workspace',
  'A Kanban board that saves as you drag',
  'Dashboard numbers computed from your real work',
];

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="flex min-h-screen bg-canvas">
      <aside className="hidden w-[44%] flex-col justify-between bg-sidebar p-10 lg:flex">
        <Brand />

        <div>
          <p className="text-2xs font-semibold uppercase tracking-[0.18em] text-indigo-300">Plan better. Build smarter. Ship faster.</p>
          <h2 className="mt-4 max-w-sm text-2xl font-semibold leading-snug text-white">
            A focused workspace for the projects you are actually building.
          </h2>
          <ul className="mt-8 space-y-3">
            {POINTS.map((point) => (
              <li key={point} className="flex items-start gap-2.5 text-sm text-slate-300">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-300" aria-hidden="true" />
                {point}
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-slate-500">DevTrack - Your Personal Developer Workspace</p>
      </aside>

      <main className="flex flex-1 items-center justify-center px-5 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <div className="inline-flex rounded-lg bg-sidebar px-3 py-2">
              <Brand />
            </div>
          </div>

          <h1 className="text-xl font-semibold tracking-tight text-ink">{title}</h1>
          <p className="mt-1 text-sm text-muted">{subtitle}</p>

          <div className="mt-6">{children}</div>

          {footer ? <div className="mt-6 text-sm text-muted">{footer}</div> : null}
        </div>
      </main>
    </div>
  );
}
