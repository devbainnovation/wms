'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/auth-context';
import { Menu, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { ADMIN_NAVIGATION_ITEMS } from '@/config/navigation.config';

interface TopbarProps {
  onMobileMenuToggle: () => void;
  desktopSidebarOpen?: boolean;
  onDesktopSidebarToggle?: () => void;
}

export function Topbar({
  onMobileMenuToggle,
  desktopSidebarOpen = true,
  onDesktopSidebarToggle,
}: TopbarProps) {
  const pathname = usePathname();
  const { session } = useAuth();

  // Find matching section label
  const currentNav = ADMIN_NAVIGATION_ITEMS.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
  );

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-slate-200/80 bg-white/80 px-4 sm:px-6 backdrop-blur-md shadow-xs">
      {/* Left: Mobile & Desktop Menu Toggles + Breadcrumb */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMobileMenuToggle}
          className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>

        {onDesktopSidebarToggle && (
          <button
            onClick={onDesktopSidebarToggle}
            className="hidden lg:inline-flex rounded-xl p-2 text-slate-600 hover:bg-slate-100 hover:text-teal-700 transition-colors"
            aria-label={desktopSidebarOpen ? 'Hide menu' : 'Show menu'}
            title={desktopSidebarOpen ? 'Hide menu' : 'Show menu'}
          >
            {desktopSidebarOpen ? <PanelLeftClose size={20} /> : <PanelLeftOpen size={20} />}
          </button>
        )}

        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            {currentNav?.label || 'Overview'}
          </h2>
          <p className="text-xs text-slate-500 hidden sm:block">
            {currentNav?.description || 'Water Management System Administration'}
          </p>
        </div>
      </div>

      {/* Right: Status Pill & Profile */}
      <div className="flex items-center gap-3">
        <div className="hidden md:flex items-center gap-2 rounded-full border border-teal-200/80 bg-teal-50/60 px-3 py-1 text-xs font-semibold text-teal-700">
          <span className="h-2 w-2 rounded-full bg-teal-500 animate-pulse" />
          Production API Connected
        </div>

        {/* User Pill */}
        <div className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/80 p-1.5 pr-3">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-600 text-white font-bold text-xs">
            {session?.username ? session.username.slice(0, 1).toUpperCase() : 'A'}
          </div>
          <div className="text-left hidden sm:block">
            <p className="text-xs font-bold text-slate-800 leading-none">{session?.username || 'Admin'}</p>
            <p className="text-[10px] text-slate-500 font-medium">{session?.role || 'Admin'}</p>
          </div>
        </div>
      </div>
    </header>
  );
}
