import { Link } from 'react-router-dom';
import { cn } from '../../utils/cn.js';

export default function Brand({ compact = false, className }) {
  return (
    <Link to="/" className={cn('flex items-center gap-2.5', className)} aria-label="DevTrack home">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 ring-1 ring-white/15">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
          <path d="M8 7.5 4 12l4 4.5" stroke="#A5B4FC" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M16 7.5 20 12l-4 4.5" stroke="#6366F1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M13.5 6l-3 12" stroke="#F8FAFC" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </span>
      {!compact ? (
        <span className="text-sm font-semibold tracking-tight text-white">
          DevTrack
          <span className="ml-1.5 hidden text-2xs font-medium text-slate-400 sm:inline">workspace</span>
        </span>
      ) : null}
    </Link>
  );
}
