'use client';

import React, { useState } from 'react';
import { Sidebar } from './sidebar';
import { Topbar } from './topbar';
import { AuthGuard } from './auth-guard';
import { X } from 'lucide-react';

export function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);

  return (
    <AuthGuard>
      <div className="flex min-h-screen bg-slate-50 text-slate-900">
        {/* Desktop Sidebar (Collapsible) */}
        <div
          className={`hidden lg:flex lg:shrink-0 transition-all duration-200 overflow-hidden ${
            desktopSidebarOpen ? 'lg:w-64' : 'lg:w-0'
          }`}
        >
          <Sidebar />
        </div>

        {/* Mobile Drawer Backdrop & Sidebar */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity duration-300"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-slate-900 shadow-2xl transition-transform duration-300">
              <div className="absolute top-4 right-4 z-10">
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                >
                  <X size={20} />
                </button>
              </div>
              <Sidebar onItemClick={() => setMobileMenuOpen(false)} />
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
          <Topbar
            onMobileMenuToggle={() => setMobileMenuOpen(true)}
            desktopSidebarOpen={desktopSidebarOpen}
            onDesktopSidebarToggle={() => setDesktopSidebarOpen((prev) => !prev)}
          />
          <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-7xl">{children}</div>
          </main>
        </div>
      </div>
    </AuthGuard>
  );
}
