import React from 'react';
import { cn } from '@/lib/utils';
import { Spinner } from './spinner';
import { Inbox } from 'lucide-react';

interface TableProps extends React.TableHTMLAttributes<HTMLTableElement> {
  isLoading?: boolean;
  isEmpty?: boolean;
  emptyMessage?: string;
}

export function Table({
  className,
  children,
  isLoading,
  isEmpty,
  emptyMessage = 'No records found',
  ...props
}: TableProps) {
  return (
    <div className="w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className={cn('w-full text-left text-sm text-slate-600', className)} {...props}>
          {children}
        </table>
      </div>

      {isLoading && (
        <div className="flex h-48 items-center justify-center border-t border-slate-100 bg-white/50 backdrop-blur-xs">
          <Spinner size={24} text="Loading data..." />
        </div>
      )}

      {!isLoading && isEmpty && (
        <div className="flex flex-col items-center justify-center py-16 text-center border-t border-slate-100">
          <div className="rounded-full bg-slate-50 p-4 text-slate-400 border border-slate-100 mb-3">
            <Inbox size={28} />
          </div>
          <p className="text-sm font-semibold text-slate-700">{emptyMessage}</p>
          <p className="text-xs text-slate-400 mt-1">Try adjusting your filters or search query.</p>
        </div>
      )}
    </div>
  );
}

export function TableHeader({ className, ...props }: React.HTMLAttributes<HTMLTableSectionElement>) {
  return <thead className={cn('bg-slate-50/80 text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200/80', className)} {...props} />;
}

export function TableBody({ className, ...props }: React.HTMLAttributes<HTMLTableSectionElement>) {
  return <tbody className={cn('divide-y divide-slate-100', className)} {...props} />;
}

export function TableRow({ className, ...props }: React.HTMLAttributes<HTMLTableRowElement>) {
  return <tr className={cn('hover:bg-teal-50/30 transition-colors duration-150', className)} {...props} />;
}

export function TableHead({ className, ...props }: React.ThHTMLAttributes<HTMLTableCellElement>) {
  return <th className={cn('px-5 py-3.5', className)} {...props} />;
}

export function TableCell({ className, ...props }: React.TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={cn('px-5 py-4 whitespace-nowrap', className)} {...props} />;
}
