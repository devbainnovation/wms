import React from 'react';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';

interface SpinnerProps {
  className?: string;
  size?: number | string;
  text?: string;
}

export function Spinner({ className, size = 20, text }: SpinnerProps) {
  return (
    <div className={cn('flex items-center justify-center gap-2 text-primary', className)}>
      <Loader2 size={size} className="animate-spin text-teal-600" />
      {text && <span className="text-sm font-medium text-slate-600">{text}</span>}
    </div>
  );
}
