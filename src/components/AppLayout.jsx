import { useState } from 'react';
import { Outlet, useLocation, Link } from 'react-router-dom';
import { Menu, Play } from 'lucide-react';
import Sidebar from './Sidebar';
import { useBackendHealth } from '../hooks/useBackendHealth';
import { useSettings } from '../context/SettingsContext';

const PAGE_TITLES = {
  '/app': 'Overview',
  '/app/workout': 'Live Workout',
  '/app/chat': 'AI Fitness Chat',
  '/app/analytics': 'Workout Analytics',
  '/app/history': 'Workout History',
  '/app/reports': 'Workout Report',
  '/app/settings': 'Settings',
};

export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { status, lastChecked, errorMessage, recheck, apiBaseUrl } = useBackendHealth();
  const { settings } = useSettings();
  const location = useLocation();

  const isLight = settings.workspaceTheme === 'light';
  const titleKey = location.pathname.startsWith('/app/reports/')
    ? '/app/reports'
    : location.pathname;
  const pageTitle = PAGE_TITLES[titleKey] || 'Dashboard';

  return (
    <div
      className={`flex min-h-screen transition-colors duration-200 ${
        isLight ? 'bg-kinetic-surface text-kinetic-ink' : 'bg-kinetic-bg text-kinetic-text'
      }`}
    >
      <Sidebar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        healthStatus={status}
        onRecheckHealth={recheck}
        isLightWorkspace={isLight}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header
          className={`sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b px-4 sm:px-6 lg:px-8 backdrop-blur-md ${
            isLight
              ? 'bg-white/85 border-kinetic-borderLight'
              : 'bg-kinetic-bg/85 border-kinetic-border'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className={`rounded-xl border p-2 lg:hidden ${
                isLight
                  ? 'border-kinetic-borderLight text-kinetic-ink hover:bg-kinetic-surface'
                  : 'border-kinetic-border text-kinetic-text hover:bg-white/5'
              }`}
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="truncate text-lg font-bold tracking-tight">{pageTitle}</h1>
          </div>

          <div className="flex items-center gap-3">
            {location.pathname !== '/app/workout' && (
              <Link to="/app/workout" className="btn-primary !px-4 !py-2 !text-xs">
                <Play className="h-3.5 w-3.5 fill-current" />
                <span className="hidden sm:inline">Quick Start</span>
              </Link>
            )}
          </div>
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet
            context={{
              health: { status, lastChecked, errorMessage, recheck, apiBaseUrl },
              isLight,
            }}
          />
        </main>
      </div>
    </div>
  );
}
