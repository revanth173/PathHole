import React, { useState } from 'react';
import { Bell, Menu } from 'lucide-react';
import { Link } from 'react-router-dom';
import { NotificationPanel } from '../components/NotificationPanel';
import { Sidebar } from '../components/Sidebar';
import { useApp } from '../context/AppContext';
import { ROLE_LABELS } from '../utils/statusConfig';

interface DashboardLayoutProps {
  title: string;
  breadcrumb?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}

export function DashboardLayout({
  title,
  breadcrumb,
  action,
  children,
}: DashboardLayoutProps) {
  const { currentUser, notifications } = useApp();
  const [openMobile, setOpenMobile] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="min-h-screen flex bg-[#F5F7FA]">
      <Sidebar
        openMobile={openMobile}
        onCloseMobile={() => setOpenMobile(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setOpenMobile(true)}
              aria-label="Open sidebar navigation"
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              {breadcrumb && (
                <p className="text-[11px] font-medium text-slate-500 truncate">
                  {breadcrumb}
                </p>
              )}
              <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {action}

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label="Toggle notifications"
                className="relative p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#F59E0B] text-slate-950 text-[10px] font-mono font-bold flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              <NotificationPanel
                open={notifOpen}
                onClose={() => setNotifOpen(false)}
              />
            </div>

            {currentUser && (
              <Link
                to="/profile"
                className="hidden sm:flex items-center gap-2.5 pl-3 border-l border-slate-200 hover:opacity-80"
              >
                <div className="w-8 h-8 rounded-lg bg-[#142B49] text-white text-xs font-bold flex items-center justify-center">
                  {currentUser.name
                    .split(' ')
                    .slice(0, 2)
                    .map((w) => w[0])
                    .join('')
                    .toUpperCase()}
                </div>
                <div className="text-left">
                  <p className="text-xs font-semibold text-slate-900 leading-tight max-w-[140px] truncate">
                    {currentUser.name}
                  </p>
                  <p className="text-[11px] text-slate-500 leading-tight">
                    {ROLE_LABELS[currentUser.role]}
                  </p>
                </div>
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1360px] w-full mx-auto space-y-6">
          {children}
        </main>
      </div>
    </div>
  );
}
