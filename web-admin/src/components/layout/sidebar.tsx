'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { ADMIN_NAVIGATION_ITEMS } from '@/config/navigation.config';
import { useAuth } from '@/context/auth-context';
import { LogOut, Droplets, ShieldCheck, ChevronRight } from 'lucide-react';
import { ENV } from '@/config/env.config';

interface SidebarProps {
  onItemClick?: () => void;
}

export function Sidebar({ onItemClick }: SidebarProps) {
  const pathname = usePathname();
  const { session, logout, isSuperAdmin } = useAuth();

  // Filter menu items by role permission
  const filteredMenuItems = ADMIN_NAVIGATION_ITEMS.filter((item) => {
    if (!item.requiredRole) return true;
    return isSuperAdmin;
  });

  return (
    <aside className="flex h-full w-64 flex-col border-r border-slate-200/80 bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 text-slate-200 shadow-xl">
      {/* Brand Header */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-slate-800/80 bg-slate-950/40">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-teal-500 to-cyan-400 text-white shadow-md shadow-teal-500/30">
          <Droplets className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-sm font-bold tracking-tight text-white leading-tight">WMS Admin</h1>
          <p className="text-[10px] font-medium text-teal-400 tracking-wide uppercase flex items-center gap-1 mt-0.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Live Cloud
          </p>
        </div>
      </div>

      {/* Navigation List */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5">
        <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Management
        </div>

        {filteredMenuItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.id}
              href={item.href}
              onClick={onItemClick}
              className={cn(
                'group flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200',
                isActive
                  ? 'bg-gradient-to-r from-teal-600 to-cyan-700 text-white shadow-md shadow-teal-500/20 font-semibold'
                  : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
              )}
            >
              <div className="flex items-center gap-3">
                <Icon
                  size={18}
                  className={cn(
                    'transition-transform duration-200 group-hover:scale-110',
                    isActive ? 'text-white' : 'text-slate-400 group-hover:text-teal-400'
                  )}
                />
                <span>{item.label}</span>
              </div>
              {isActive && <ChevronRight size={14} className="text-white/70" />}
            </Link>
          );
        })}
      </div>

      {/* Current User & Logout Footer */}
      <div className="border-t border-slate-800/80 p-3.5 bg-slate-950/60">
        <div className="flex items-center justify-between rounded-xl p-2.5 bg-slate-900/90 border border-slate-800 mb-2">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-500/20 text-teal-400 border border-teal-500/30 font-bold text-xs">
              {session?.username ? session.username.slice(0, 2).toUpperCase() : 'AD'}
            </div>
            <div className="overflow-hidden">
              <p className="truncate text-xs font-semibold text-white">{session?.username || 'Admin'}</p>
              <p className="truncate text-[10px] text-teal-400 font-medium">{session?.role || 'Administrator'}</p>
            </div>
          </div>
          {isSuperAdmin && (
            <span title="Super Admin Privilege" className="text-amber-400">
              <ShieldCheck size={16} />
            </span>
          )}
        </div>

        <button
          onClick={() => logout()}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-500/20 hover:text-rose-300 transition-colors"
        >
          <LogOut size={14} />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
