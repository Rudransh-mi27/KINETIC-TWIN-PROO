import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Video,
  MessageSquareText,
  BarChart3,
  History,
  FileBarChart2,
  Settings,
  LogOut,
  X,
  RefreshCw,
} from 'lucide-react';
import Logo from './Logo';

const MENU_ITEMS = [
  { label: 'Overview', to: '/app', icon: LayoutDashboard, end: true },
  { label: 'Live Workout', to: '/app/workout', icon: Video },
  { label: 'AI Fitness Chat', to: '/app/chat', icon: MessageSquareText },
  { label: 'Analytics', to: '/app/analytics', icon: BarChart3 },
  { label: 'Workout History', to: '/app/history', icon: History },
  { label: 'Reports', to: '/app/reports', icon: FileBarChart2 },
  { label: 'Settings', to: '/app/settings', icon: Settings },
];

export default function Sidebar({
  mobileOpen,
  onCloseMobile,
  healthStatus,
  onRecheckHealth,
  isLightWorkspace = false,
}) {
  const navigate = useNavigate();

  const statusMeta =
    healthStatus === 'online'
      ? { dot: 'bg-emerald-400', label: 'Backend Connected', tone: 'text-emerald-300' }
      : healthStatus === 'checking'
      ? { dot: 'bg-amber-400 animate-pulse', label: 'Checking Backend…', tone: 'text-amber-300' }
      : { dot: 'bg-rose-400', label: 'Backend Offline', tone: 'text-rose-300' };

  const containerClasses = isLightWorkspace
    ? 'bg-white border-r border-kinetic-borderLight text-kinetic-ink'
    : 'bg-[#0C242B] border-r border-kinetic-border text-kinetic-text';

  const navContent = (
    <div className={`flex h-full flex-col ${containerClasses}`}>
      {/* Brand Header */}
      <div
        className={`flex h-16 items-center justify-between px-5 border-b ${
          isLightWorkspace ? 'border-kinetic-borderLight' : 'border-kinetic-border'
        }`}
      >
        <Link to="/" onClick={onCloseMobile}>
          <Logo variant={isLightWorkspace ? 'light' : 'dark'} size="sm" />
        </Link>
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-1.5 lg:hidden hover:bg-white/10"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Dashboard navigation">
        <p
          className={`px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider ${
            isLightWorkspace ? 'text-kinetic-inkMuted/70' : 'text-kinetic-muted/60'
          }`}
        >
          Workspace
        </p>
        {MENU_ITEMS.map(({ label, to, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onCloseMobile}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150 ${
                isActive
                  ? isLightWorkspace
                    ? 'bg-kinetic-bg text-kinetic-accent shadow-sm'
                    : 'bg-kinetic-accent/15 text-kinetic-accentLight border border-kinetic-accent/25'
                  : isLightWorkspace
                  ? 'text-kinetic-inkMuted hover:bg-kinetic-surface hover:text-kinetic-ink border border-transparent'
                  : 'text-kinetic-muted hover:bg-white/5 hover:text-kinetic-text border border-transparent'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Backend Health Status Pill */}
      <div className="px-3 pb-3">
        <div
          className={`rounded-2xl border p-3 ${
            isLightWorkspace
              ? 'border-kinetic-borderLight bg-kinetic-surface'
              : 'border-kinetic-border bg-kinetic-secondary/60'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className={`h-2 w-2 rounded-full shrink-0 ${statusMeta.dot}`} />
              <span
                className={`truncate text-xs font-semibold ${
                  isLightWorkspace ? 'text-kinetic-ink' : statusMeta.tone
                }`}
              >
                {statusMeta.label}
              </span>
            </div>
            <button
              type="button"
              onClick={onRecheckHealth}
              title="Re-check backend health"
              aria-label="Re-check backend health"
              className={`rounded-lg p-1 transition-colors ${
                isLightWorkspace
                  ? 'text-kinetic-inkMuted hover:bg-black/5'
                  : 'text-kinetic-muted hover:bg-white/10 hover:text-kinetic-text'
              }`}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${healthStatus === 'checking' ? 'animate-spin' : ''}`}
              />
            </button>
          </div>
          <p
            className={`mt-1 font-mono text-[10px] truncate ${
              isLightWorkspace ? 'text-kinetic-inkMuted' : 'text-kinetic-muted/80'
            }`}
          >
            GET /api/health
          </p>
        </div>
      </div>

      {/* Logout */}
      <div
        className={`border-t p-3 ${
          isLightWorkspace ? 'border-kinetic-borderLight' : 'border-kinetic-border'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            onCloseMobile?.();
            navigate('/');
          }}
          className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
            isLightWorkspace
              ? 'text-kinetic-inkMuted hover:bg-rose-50 hover:text-rose-700'
              : 'text-kinetic-muted hover:bg-rose-500/10 hover:text-rose-300'
          }`}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0">{navContent}</aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[82vw] h-full shadow-2xl">{navContent}</aside>
        </div>
      )}
    </>
  );
}
