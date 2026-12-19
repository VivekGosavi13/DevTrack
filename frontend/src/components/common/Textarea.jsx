import { useId } from 'react';
import { cn } from '../../utils/cn.js';

export default function Textarea({ label, error, hint, className, id, rows = 3, ...props }) {
  const generatedId = useId();
  const fieldId = id || generatedId;

  return (
    <div className={cn('w-full', className)}>
      {label ? (
        <label htmlFor={fieldId} className="label">
          {label}
        </label>
      ) : null}
      <textarea
        id={fieldId}
        rows={rows}
        aria-invalid={error ? 'true' : undefined}
        className={cn(
          'w-full resize-y rounded-md border bg-surface px-3 py-2 text-sm text-ink placeholder:text-slate-400 transition-colors',
          error ? 'border-danger' : 'border-line hover:border-slate-300 focus:border-accent'
        )}
        {...props}
      />
      {error ? (
        <p className="error-text" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="hint">{hint}</p>
      ) : null}
    </div>
  );
}
