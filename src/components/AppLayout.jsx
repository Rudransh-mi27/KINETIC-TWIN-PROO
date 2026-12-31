import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Video,
  MessageSquareText,
  BarChart3,
  History,
  FileBarChart2,
  Settings,
  Menu,
  X,
  ArrowUpRight,
  RefreshCw,
} from 'lucide-react';
import Logo from './Logo';
import { ScrollProgressBar } from './ScrollEffects';
import { useBackendHealth } from '../hooks/useBackendHealth';
import { useSettings } from '../context/SettingsContext';

const IS_DEV = Boolean(import.meta.env.DEV);

const NAV_ITEMS = [
  { label: 'Overview', to: '/app', icon: LayoutDashboard, end: true },
  { label: 'Workout', to: '/app/workout', icon: Video },
  { label: 'AI Chat', to: '/app/chat', icon: MessageSquareText },
  { label: 'Analytics', to: '/app/analytics', icon: BarChart3 },
  { label: 'History', to: '/app/history', icon: History },
  { label: 'Reports', to: '/app/reports', icon: FileBarChart2 },
  { label: 'Settings', to: '/app/settings', icon: Settings },
];

export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { status, lastChecked, errorMessage, recheck, apiBaseUrl } = useBackendHealth();
  const { settings } = useSettings();
  const location = useLocation();

  const isLight = settings.workspaceTheme === 'light';
  const isFullScreenChat = location.pathname === '/app/chat';
  const isWorkoutPage = location.pathname === '/app/workout';

  const statusMeta =
    status === 'online'
      ? { dot: 'bg-emerald-400', label: IS_DEV ? 'Backend Connected' : 'Online' }
      : status === 'checking'
        ? { dot: 'bg-amber-400 animate-pulse', label: IS_DEV ? 'Checking…' : 'Connecting…' }
        : { dot: 'bg-rose-400', label: IS_DEV ? 'Offline' : 'Unavailable' };

  return (
    <div
      className={`flex min-h-screen flex-col overflow-x-clip transition-colors duration-200 ${isFullScreenChat ? 'h-[100dvh] max-h-[100dvh] overflow-hidden' : ''
        } ${isLight ? 'bg-luxe-stone text-luxe-ink' : 'bg-luxe-dark text-luxe-stone'}`}
    >
      {/* Keep progress bar mounted to avoid route-switch header jitter */}
      <div className={isFullScreenChat ? 'invisible pointer-events-none' : ''} aria-hidden={isFullScreenChat}>
        <ScrollProgressBar />
      </div>
      <header
        className={`sticky top-0 z-40 shrink-0 px-3 py-2.5 sm:px-6 sm:py-3 lg:px-8 border-b backdrop-blur-xl ${isLight
          ? 'bg-luxe-stone/90 border-luxe-borderLight'
          : 'bg-luxe-dark/90 border-white/10'
          }`}
      >
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 xl:grid xl:grid-cols-[1fr_auto_1fr]">
          {/* Brand Pill */}
          <Link
            to="/"
            aria-label="KinetiQ Pro home"
            className={`inline-flex shrink-0 justify-self-start items-center rounded-full border px-3 py-1.5 transition-transform hover:scale-[1.02] ${
              isLight
                ? 'bg-white border-luxe-ink/10 shadow-sm'
                : 'bg-luxe-surface border-white/12'
            }`}
          >
            <Logo variant={isLight ? 'light' : 'dark'} size="sm" luxe />
          </Link>

          {/* Center Floating Pill Nav (Desktop — locked to exact center) */}
          <nav
            aria-label="Workspace navigation"
            className={`hidden xl:flex justify-self-center items-center gap-1 rounded-full border p-1 ${
              isLight
                ? 'bg-white border-luxe-ink/10 shadow-sm'
                : 'bg-luxe-surface border-white/10'
            }`}
          >
            {NAV_ITEMS.map(({ label, to, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-all duration-150 ${isActive
                    ? 'bg-luxe-lime text-luxe-ink shadow-sm'
                    : isLight
                      ? 'text-luxe-inkMuted hover:bg-luxe-stone hover:text-luxe-ink'
                      : 'text-luxe-muted hover:bg-white/[0.06] hover:text-luxe-stone'
                  }`
                }
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>

          {/* Compact Medium-Screen Scrollable Pills */}
          <nav
            aria-label="Workspace quick navigation"
            className={`hidden md:flex xl:hidden items-center gap-1 overflow-x-auto no-scrollbar rounded-full border p-1 max-w-[52vw] ${isLight
              ? 'bg-white border-luxe-ink/10'
              : 'bg-luxe-surface border-white/10'
              }`}
          >
            {NAV_ITEMS.map(({ label, to, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${isActive
                    ? 'bg-luxe-lime text-luxe-ink'
                    : isLight
                      ? 'text-luxe-inkMuted hover:text-luxe-ink'
                      : 'text-luxe-muted hover:text-luxe-stone'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>

          {/* Right Controls: Dev-Only Live Status Pill + Quick Start CTA + Mobile Menu */}
          <div className="flex items-center justify-self-end gap-2 shrink-0">
            {IS_DEV && (
              <button
                type="button"
                onClick={recheck}
                title={`${statusMeta.label} · GET /api/health`}
                aria-label="Re-check backend health"
                className={`hidden sm:inline-flex items-center justify-center gap-2 rounded-full border px-3 py-2 text-[11px] font-semibold transition-colors lg:min-w-[152px] ${
                  isLight
                    ? 'bg-white border-luxe-ink/10 text-luxe-ink hover:bg-luxe-stoneAlt'
                    : 'bg-luxe-surface border-white/12 text-luxe-stone hover:bg-luxe-surfaceAlt'
                }`}
              >
                <span className={`h-2 w-2 shrink-0 rounded-full ${statusMeta.dot}`} />
                <span className="hidden lg:inline whitespace-nowrap">{statusMeta.label}</span>
                <RefreshCw className={`h-3 w-3 shrink-0 opacity-70 ${status === 'checking' ? 'animate-spin' : ''}`} />
              </button>
            )}

            <Link
              to="/app/workout"
              aria-hidden={isWorkoutPage}
              tabIndex={isWorkoutPage ? -1 : undefined}
              className={`inline-flex items-center gap-2 rounded-full bg-luxe-lime pl-4 pr-1.5 py-1.5 text-xs font-bold text-luxe-ink shadow-sm transition-all hover:bg-luxe-limeHover hover:-translate-y-0.5 ${
                isWorkoutPage ? 'invisible pointer-events-none' : ''
              }`}
            >
              <span className="hidden sm:inline whitespace-nowrap">Quick Start</span>
              <span className="sm:hidden whitespace-nowrap">Start</span>
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-luxe-ink text-luxe-lime">
                <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className={`inline-flex md:hidden h-9 w-9 items-center justify-center rounded-full border ${isLight
                ? 'bg-white border-luxe-ink/10 text-luxe-ink'
                : 'bg-luxe-surface border-white/12 text-luxe-stone'
                }`}
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside
            className={`relative z-10 flex w-72 max-w-[82vw] flex-col p-4 shadow-2xl ${isLight ? 'bg-luxe-stone text-luxe-ink' : 'bg-luxe-dark text-luxe-stone border-r border-white/10'
              }`}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <Logo variant={isLight ? 'light' : 'dark'} size="sm" luxe />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-full p-1.5 hover:bg-white/10"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="mt-4 flex-1 space-y-1.5" aria-label="Mobile workspace navigation">
              {NAV_ITEMS.map(({ label, to, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition-colors ${isActive
                      ? 'bg-luxe-lime text-luxe-ink'
                      : isLight
                        ? 'text-luxe-inkMuted hover:bg-luxe-stoneAlt hover:text-luxe-ink'
                        : 'text-luxe-muted hover:bg-white/5 hover:text-luxe-stone'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>

            {IS_DEV && (
              <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-xs flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-semibold">
                  <span className={`h-2 w-2 rounded-full ${statusMeta.dot}`} />
                  {statusMeta.label}
                </span>
                <button type="button" onClick={recheck} className="p-1 opacity-75 hover:opacity-100">
                  <RefreshCw className={`h-3.5 w-3.5 ${status === 'checking' ? 'animate-spin' : ''}`} />
                </button>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Main Content — Edge-to-edge full screen on AI Chat, airy centered max-w on other pages */}
      <main
        className={
          isFullScreenChat
            ? 'flex-1 min-h-0 w-full flex flex-col overflow-hidden'
            : 'mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8'
        }
      >
        <Outlet
          context={{
            health: { status, lastChecked, errorMessage, recheck, apiBaseUrl },
            isLight,
          }}
        />
      </main>
    </div>
  );
}
