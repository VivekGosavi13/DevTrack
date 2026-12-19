import { useId } from 'react';
import { cn } from '../../utils/cn.js';

export default function Input({ label, error, hint, className, id, required, ...props }) {
  const generatedId = useId();
  const inputId = id || generatedId;

  return (
    <div className={cn('w-full', className)}>
      {label ? (
        <label htmlFor={inputId} className="label">
          {label}
          {required ? <span className="ml-0.5 text-danger">*</span> : null}
        </label>
      ) : null}
      <input
        id={inputId}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
        className={cn(
          'h-9 w-full rounded-md border bg-surface px-3 text-sm text-ink placeholder:text-slate-400 transition-colors',
          error ? 'border-danger focus:border-danger' : 'border-line hover:border-slate-300 focus:border-accent',
          'disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-muted'
        )}
        {...props}
      />
      {error ? (
        <p id={`${inputId}-error`} className="error-text" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={`${inputId}-hint`} className="hint">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
