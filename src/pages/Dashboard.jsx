import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Calendar,
  Gauge,
  MessageSquareText,
  Play,
  RefreshCw,
  Repeat,
  ServerCrash,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import ChartCard from '../components/ChartCard';
import WorkoutCard from '../components/WorkoutCard';
import StatePanel from '../components/StatePanel';
import { Reveal } from '../components/ScrollEffects';
import { useSessions } from '../hooks/useSessions';
import { getSessionReport } from '../services/api';
import { formatShortDate } from '../utils/formatters';

export default function Dashboard() {
  const { health, isLight } = useOutletContext();
  const { sessions, loading, error, refresh } = useSessions();
  const [avgVelocityValue, setAvgVelocityValue] = useState(null);

  useEffect(() => {
    let active = true;
    const loadLatestVelocity = async () => {
      if (!sessions.length) {
        setAvgVelocityValue(null);
        return;
      }
      try {
        const latest = sessions[0];
        const report = await getSessionReport(latest.id);
        if (active && typeof report?.avgVelocity === 'number') {
          setAvgVelocityValue(report.avgVelocity);
        } else if (active) {
          setAvgVelocityValue(null);
        }
      } catch {
        if (active) setAvgVelocityValue(null);
      }
    };
    loadLatestVelocity();
    return () => {
      active = false;
    };
  }, [sessions]);

  const todayStr = new Date().toDateString();
  const todaySessions = sessions.filter((s) => {
    const d = new Date(s.createdAt);
    return !Number.isNaN(d.getTime()) && d.toDateString() === todayStr;
  });

  const totalReps = sessions.reduce((acc, s) => acc + (Number(s.totalReps) || 0), 0);
  const todayReps = todaySessions.reduce((acc, s) => acc + (Number(s.totalReps) || 0), 0);

  const chartData = [...sessions]
    .slice(0, 12)
    .reverse()
    .map((s, idx) => ({
      name: formatShortDate(s.createdAt) || `#${idx + 1}`,
      reps: Number(s.totalReps) || 0,
      riskScore: Number(s.riskScore) || 0,
    }));

  return (
    <div className="space-y-5">
      {/* Top Asymmetric Row: Hero Welcome (8 cols) + Volt Lime Featured Velocity Card (4 cols) */}
      <Reveal>
        <section className="grid gap-5 lg:grid-cols-12">
        <div
          className={`lg:col-span-8 relative overflow-hidden rounded-[2rem] border p-7 sm:p-9 flex flex-col justify-between ${
            isLight
              ? 'bg-luxe-dark text-luxe-stone border-luxe-dark'
              : 'bg-gradient-to-br from-[#232822] via-luxe-surface to-luxe-dark border-white/10'
          }`}
        >
          <div className="flex items-start justify-between gap-4">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-luxe-lime">
              <span className="h-1.5 w-1.5 rounded-full bg-luxe-lime" />
              KinetiQ Pro Workspace
            </span>
            <button
              type="button"
              onClick={() => {
                health.recheck();
                refresh();
              }}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-luxe-stone transition-colors hover:border-luxe-lime/50 hover:text-luxe-lime"
              title="Refresh dashboard data"
              aria-label="Refresh dashboard data"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <div className="mt-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-2xl sm:text-4xl font-bold tracking-[-0.025em] leading-[1.08]">
                Ready for your next
                <br className="hidden sm:block" /> tracked session?
              </h1>
              <p className="mt-2.5 max-w-md text-sm text-luxe-muted">
                Track reps, joint angles, posture cues, and movement velocity live via webcam.
              </p>
            </div>
            <Link
              to="/app/workout"
              className="group shrink-0 inline-flex items-center gap-2.5 rounded-full bg-luxe-lime pl-5 pr-1.5 py-1.5 text-sm font-bold text-luxe-ink shadow-glow transition-all hover:bg-luxe-limeHover hover:-translate-y-0.5"
            >
              <span>Start Workout</span>
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-luxe-ink text-luxe-lime transition-transform group-hover:rotate-12">
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </Link>
          </div>
        </div>

        {/* Highlighted Electric Volt Lime Hero Metric */}
        <div className="lg:col-span-4 flex flex-col justify-between rounded-[2rem] bg-luxe-lime p-7 sm:p-8 text-luxe-ink">
          <div className="flex items-start justify-between gap-3">
            <span className="text-xs font-bold uppercase tracking-wider text-luxe-ink/75">
              Latest Avg Velocity
            </span>
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-luxe-ink text-luxe-lime">
              <Gauge className="h-5 w-5" />
            </div>
          </div>

          <div className="mt-8">
            <p className="font-mono text-4xl sm:text-5xl font-bold tracking-tight leading-none">
              {avgVelocityValue !== null ? `${avgVelocityValue}` : '—'}
              {avgVelocityValue !== null && (
                <span className="ml-1.5 text-lg font-semibold text-luxe-ink/70">m/s</span>
              )}
            </p>
            <p className="mt-2.5 text-xs font-medium text-luxe-ink/75">
              {avgVelocityValue !== null
                ? 'From your latest saved session report'
                : 'Save a workout to calculate average velocity'}
            </p>
          </div>
        </div>
      </section>
      </Reveal>

      {/* Service Offline Notice */}
      {health.status === 'offline' && (
        <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-amber-400/35 bg-amber-500/10 p-4 text-xs text-amber-200">
          <div className="flex items-start gap-2.5">
            <ServerCrash className="h-4 w-4 shrink-0 mt-0.5 text-amber-300" />
            <div>
              <p className="font-semibold text-amber-100">
                {import.meta.env.DEV && health.apiBaseUrl
                  ? `Backend API unreachable (${health.apiBaseUrl})`
                  : 'Service temporarily unavailable'}
              </p>
              <p className="mt-0.5 opacity-90">
                {health.errorMessage ||
                  (import.meta.env.DEV
                    ? 'Verify the backend server is reachable to load saved sessions and store new workouts.'
                    : 'Unable to load your latest workouts right now. Please try again shortly.')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              health.recheck();
              refresh();
            }}
            className="rounded-full border border-amber-300/40 bg-amber-400/10 px-3 py-1.5 text-xs font-semibold text-amber-100 hover:bg-amber-400/20"
          >
            {import.meta.env.DEV ? 'Retry Health Check' : 'Try Again'}
          </button>
        </div>
      )}

      {/* Middle Asymmetric Bento Stats (5 / 4 / 3 — distinct proportions & surfaces) */}
      <Reveal delay={90}>
        <section className="grid gap-5 md:grid-cols-12">
        <div
          className={`md:col-span-5 flex items-center justify-between gap-4 rounded-[2rem] border p-6 sm:p-7 ${
            isLight
              ? 'bg-white border-luxe-borderLight text-luxe-ink'
              : 'bg-luxe-surface border-white/10 text-luxe-stone'
          }`}
        >
          <div>
            <span className={`text-[11px] font-bold uppercase tracking-wider ${isLight ? 'text-luxe-inkMuted' : 'text-luxe-muted'}`}>
              Today&apos;s Summary
            </span>
            <p className="mt-2 font-mono text-3xl sm:text-4xl font-bold tracking-tight">
              {loading ? '…' : error ? '—' : `${todaySessions.length} session${todaySessions.length === 1 ? '' : 's'}`}
            </p>
            <p className={`mt-1.5 text-xs ${isLight ? 'text-luxe-inkMuted' : 'text-luxe-muted'}`}>
              {error
                ? import.meta.env.DEV
                  ? 'Backend unavailable'
                  : 'Unavailable'
                : `${todayReps} reps logged today`}
            </p>
          </div>
          <div
            className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border ${
              isLight
                ? 'bg-luxe-ink text-luxe-lime border-luxe-ink'
                : 'bg-luxe-lime/15 text-luxe-lime border-luxe-lime/30'
            }`}
          >
            <Calendar className="h-6 w-6" />
          </div>
        </div>

        <div
          className={`md:col-span-4 flex flex-col justify-between rounded-[2rem] border p-6 sm:p-7 ${
            isLight
              ? 'bg-luxe-stoneAlt border-luxe-borderLight text-luxe-ink'
              : 'bg-luxe-surfaceAlt border-white/10 text-luxe-stone'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-bold uppercase tracking-wider ${isLight ? 'text-luxe-inkMuted' : 'text-luxe-muted'}`}>
              Completed Sessions
            </span>
            <Activity className={`h-4 w-4 ${isLight ? 'text-luxe-ink' : 'text-luxe-lime'}`} />
          </div>
          <div className="mt-4 flex items-baseline gap-3">
            <p className="font-mono text-4xl font-bold tracking-tight">
              {loading ? '…' : error ? '—' : sessions.length}
            </p>
            <span className={`text-xs ${isLight ? 'text-luxe-inkMuted' : 'text-luxe-muted'}`}>
              {sessions.length === 0 && !error
                ? 'None yet'
                : import.meta.env.DEV
                ? 'GET /api/sessions'
                : 'Saved workouts'}
            </span>
          </div>
        </div>

        <div className="md:col-span-3 flex flex-col justify-between rounded-[2rem] bg-luxe-stone p-6 sm:p-7 text-luxe-ink border border-luxe-ink/8">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-luxe-inkMuted">
              Total Reps
            </span>
            <Repeat className="h-4 w-4 text-luxe-ink" />
          </div>
          <div className="mt-4">
            <p className="font-mono text-4xl font-bold tracking-tight">
              {loading ? '…' : error ? '—' : totalReps}
            </p>
            <p className="mt-1 text-[11px] text-luxe-inkMuted">All saved sessions</p>
          </div>
        </div>
      </section>
      </Reveal>

      {/* Performance Chart + Recent Activity */}
      <Reveal delay={140}>
        <section className="grid gap-5 lg:grid-cols-12">
        <ChartCard
          title="Recent Session Reps & Risk Trend"
          subtitle={
            import.meta.env.DEV
              ? 'Built strictly from real backend workout history (up to 12 most recent sessions)'
              : 'From your up to 12 most recent saved sessions'
          }
          badge={import.meta.env.DEV ? 'GET /api/sessions' : 'Recent History'}
          light={isLight}
          className="lg:col-span-7 !rounded-[2rem]"
        >
          {loading ? (
            <StatePanel type="loading" title="Loading session data…" light={isLight} />
          ) : error ? (
            <StatePanel
              type="error"
              title="Unable to load chart data"
              message={error}
              light={isLight}
            />
          ) : chartData.length === 0 ? (
            <StatePanel
              type="empty"
              title="No workout sessions recorded yet"
              message={
                import.meta.env.DEV
                  ? 'Complete a webcam workout and save it to POST /api/sessions to populate your performance charts.'
                  : 'Complete and save a workout to populate your performance charts.'
              }
              action={
                <Link to="/app/workout" className="btn-primary !py-2.5">
                  Start First Workout
                </Link>
              }
              light={isLight}
            />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="repsArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#D8F740" stopOpacity={0.38} />
                      <stop offset="95%" stopColor="#D8F740" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={isLight ? 'rgba(16,20,17,0.08)' : 'rgba(243,244,239,0.08)'}
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: isLight ? '#545B55' : '#A8B0A9', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: isLight ? '#545B55' : '#A8B0A9', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#171B18',
                      borderColor: 'rgba(216,247,64,0.35)',
                      borderRadius: '14px',
                      color: '#F3F4EF',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="reps"
                    name="Repetitions"
                    stroke="#D8F740"
                    strokeWidth={2.5}
                    fill="url(#repsArea)"
                  />
                  <Area
                    type="monotone"
                    dataKey="riskScore"
                    name="Risk Score (est.)"
                    stroke="#F3F4EF"
                    strokeDasharray="4 4"
                    strokeWidth={1.6}
                    fill="none"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>

        {/* Quick Navigation & Recent Sessions */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-base font-bold">Recent Workout Activity</h3>
            {sessions.length > 0 && (
              <Link
                to="/app/history"
                className={`text-xs font-bold hover:underline ${
                  isLight ? 'text-luxe-ink' : 'text-luxe-lime'
                }`}
              >
                View all
              </Link>
            )}
          </div>

          {loading ? (
            <StatePanel type="loading" title="Fetching recent activity…" light={isLight} />
          ) : error ? (
            <StatePanel
              type="error"
              title="History unavailable"
              message="Unable to load saved workouts right now."
              light={isLight}
            />
          ) : sessions.length === 0 ? (
            <div
              className={`rounded-[2rem] border p-6 space-y-4 ${
                isLight
                  ? 'bg-white border-luxe-borderLight shadow-cardLight'
                  : 'bg-luxe-surface border-white/10'
              }`}
            >
              <p className={`text-sm ${isLight ? 'text-luxe-inkMuted' : 'text-luxe-muted'}`}>
                No completed workouts saved yet. Explore workspace modules below:
              </p>
              <div className="grid gap-2.5">
                <Link
                  to="/app/workout"
                  className={`flex items-center gap-3 rounded-2xl border p-3.5 text-sm font-semibold transition-colors ${
                    isLight
                      ? 'border-luxe-borderLight hover:bg-luxe-stone'
                      : 'border-white/10 hover:bg-white/5'
                  }`}
                >
                  <Play className="h-4 w-4 text-luxe-lime" />
                  Live Webcam Tracking
                </Link>
                <Link
                  to="/app/chat"
                  className={`flex items-center gap-3 rounded-2xl border p-3.5 text-sm font-semibold transition-colors ${
                    isLight
                      ? 'border-luxe-borderLight hover:bg-luxe-stone'
                      : 'border-white/10 hover:bg-white/5'
                  }`}
                >
                  <MessageSquareText className="h-4 w-4 text-luxe-lime" />
                  Kinetic AI Coach Chat
                </Link>
                <Link
                  to="/app/analytics"
                  className={`flex items-center gap-3 rounded-2xl border p-3.5 text-sm font-semibold transition-colors ${
                    isLight
                      ? 'border-luxe-borderLight hover:bg-luxe-stone'
                      : 'border-white/10 hover:bg-white/5'
                  }`}
                >
                  <BarChart3 className="h-4 w-4 text-luxe-lime" />
                  Analytics &amp; Reports
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {sessions.slice(0, 3).map((session) => (
                <WorkoutCard key={session.id} session={session} light={isLight} />
              ))}
            </div>
          )}
        </div>
      </section>
      </Reveal>
    </div>
  );
}
