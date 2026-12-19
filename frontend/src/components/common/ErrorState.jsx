import { AlertCircle, RotateCw } from 'lucide-react';
import Button from './Button.jsx';
import { cn } from '../../utils/cn.js';

export default function ErrorState({ message = 'We could not load this data.', onRetry, className }) {
  return (
    <div className={cn('flex flex-col items-center justify-center rounded-lg border border-line bg-surface px-6 py-10 text-center', className)}>
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-danger-50 text-danger">
        <AlertCircle className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="text-sm font-semibold text-ink">Something went wrong</h3>
      <p className="mt-1 max-w-sm text-sm text-muted">{message}</p>
      {onRetry ? (
        <Button variant="secondary" size="sm" className="mt-4" icon={RotateCw} onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}
