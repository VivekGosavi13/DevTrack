import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn.js';

const VARIANTS = {
  primary: 'bg-accent text-white hover:bg-accent-600 active:bg-accent-700 border border-transparent shadow-sm',
  secondary: 'bg-surface text-ink border border-line hover:bg-canvas active:bg-slate-100 shadow-sm',
  ghost: 'bg-transparent text-muted border border-transparent hover:bg-slate-100 hover:text-ink',
  danger: 'bg-danger text-white border border-transparent hover:bg-red-700 shadow-sm',
  subtle: 'bg-accent-50 text-accent-600 border border-transparent hover:bg-accent-100',
};

const SIZES = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-9 px-3.5 text-sm gap-2',
  lg: 'h-11 px-5 text-sm gap-2',
  icon: 'h-9 w-9 justify-center',
};

export default function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon: Icon,
  iconRight: IconRight,
  className,
  children,
  type = 'button',
  disabled,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center rounded-md font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-55',
        VARIANTS[variant],
        SIZES[size],
        className
      )}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : Icon ? <Icon className="h-4 w-4" aria-hidden="true" /> : null}
      {children}
      {IconRight ? <IconRight className="h-4 w-4" aria-hidden="true" /> : null}
    </button>
  );
}
