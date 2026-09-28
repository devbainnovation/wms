import React from 'react';
import { cn } from '@/lib/utils';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'success' | 'danger' | 'warning' | 'info' | 'neutral' | 'primary';
  size?: 'sm' | 'md';
}

export function Badge({
  className,
  variant = 'neutral',
  size = 'md',
  children,
  ...props
}: BadgeProps) {
  const variants = {
    success: 'bg-emerald-50 text-emerald-700 border-emerald-200/60 ring-1 ring-emerald-500/10',
    danger: 'bg-rose-50 text-rose-700 border-rose-200/60 ring-1 ring-rose-500/10',
    warning: 'bg-amber-50 text-amber-700 border-amber-200/60 ring-1 ring-amber-500/10',
    info: 'bg-sky-50 text-sky-700 border-sky-200/60 ring-1 ring-sky-500/10',
    neutral: 'bg-slate-50 text-slate-700 border-slate-200 ring-1 ring-slate-400/10',
    primary: 'bg-teal-50 text-teal-700 border-teal-200/60 ring-1 ring-teal-500/10',
  };

  const sizes = {
    sm: 'px-2 py-0.5 text-[10px] font-semibold',
    md: 'px-2.5 py-1 text-xs font-semibold',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border tracking-wide uppercase',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
