import { Link } from 'react-router-dom';
import { cn } from '../../utils/cn.js';

const TONES = {
  default: 'text-muted',
  accent: 'text-accent',
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-danger',
};

export default function StatCard({ label, value, icon: Icon, tone = 'default', hint, to, emphasis = false }) {
  const content = (
    <>
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-muted">{label}</p>
        {Icon ? <Icon className={cn('h-4 w-4 shrink-0', TONES[tone])} aria-hidden="true" /> : null}
      </div>
      <p className={cn('mt-2 text-2xl font-semibold tracking-tight', emphasis ? 'text-ink' : 'text-ink')}>{value}</p>
      {hint ? <p className="mt-0.5 text-2xs text-muted">{hint}</p> : null}
    </>
  );

  const className = cn(
    'card block p-3.5 transition-colors',
    to ? 'hover:border-slate-300 hover:bg-canvas/40' : '',
    tone === 'danger' && Number(value) > 0 ? 'border-red-200' : ''
  );

  if (to) {
    return (
      <Link to={to} className={className}>
        {content}
      </Link>
    );
  }

  return <div className={className}>{content}</div>;
}
