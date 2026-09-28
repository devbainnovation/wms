import React from 'react';
import { cn } from '@/lib/utils';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  glass?: boolean;
}

export function Card({ className, glass = false, children, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition-all duration-200',
        glass && 'bg-white/80 backdrop-blur-md border-white/40 shadow-lg shadow-slate-100',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export interface MetricCardProps {
  title: string;
  value: number | string;
  icon: React.ReactNode;
  gradient: string;
  subtitle?: string;
  onClick?: () => void;
}

export function MetricCard({ title, value, icon, gradient, subtitle, onClick }: MetricCardProps) {
  return (
    <div
      onClick={onClick}
      className={cn(
        'group relative overflow-hidden rounded-2xl p-6 text-white shadow-lg transition-all duration-300 hover:-translate-y-1 hover:shadow-xl',
        gradient,
        onClick && 'cursor-pointer'
      )}
    >
      {/* Background ambient glow */}
      <div className="pointer-events-none absolute -right-6 -bottom-6 h-28 w-28 rounded-full bg-white/10 blur-xl group-hover:scale-150 transition-transform duration-500" />

      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider text-white/80">{title}</span>
        <div className="rounded-xl bg-white/20 p-2.5 backdrop-blur-sm transition-transform duration-300 group-hover:scale-110">
          {icon}
        </div>
      </div>

      <div className="mt-4">
        <div className="text-3xl font-extrabold tracking-tight">{value}</div>
        {subtitle && <p className="mt-1 text-xs text-white/80 font-medium">{subtitle}</p>}
      </div>
    </div>
  );
}
