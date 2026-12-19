import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-6">
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-surface text-muted">
          <Compass className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="text-2xs font-semibold uppercase tracking-[0.2em] text-muted">404</p>
        <h1 className="mt-2 text-xl font-semibold text-ink">This page does not exist</h1>
        <p className="mt-1 text-sm text-muted">The link may be old, or the page may have moved.</p>
        <Link
          to="/"
          className="mt-5 inline-flex h-9 items-center rounded-md bg-accent px-4 text-sm font-medium text-white transition-colors hover:bg-accent-600"
        >
          Back to overview
        </Link>
      </div>
    </div>
  );
}
