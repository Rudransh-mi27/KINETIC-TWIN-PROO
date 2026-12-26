import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  Activity,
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
import MetricCard from '../components/MetricCard';
import ChartCard from '../components/ChartCard';
import WorkoutCard from '../components/WorkoutCard';
import StatePanel from '../components/StatePanel';
import { useSessions } from '../hooks/useSessions';
import { getSessionReport } from '../services/api';
import { formatShortDate } from '../utils/formatters';

export default function Dashboard() {
  const { health, isLight } = useOutletContext();
  const { sessions, loading, error, refresh } = useSessions();
  const [avgVelocityValue, setAvgVelocityValue] = useState(null);

  // Pull real average velocity from the latest session report (GET /sessions/:id/report)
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
    <div className="space-y-6">
      {/* Welcome Banner */}
      <section
        className={`relative overflow-hidden rounded-3xl border p-6 sm:p-8 ${
          isLight
            ? 'bg-kinetic-bg text-kinetic-text border-kinetic-bg'
            : 'bg-gradient-to-br from-[#173E46] to-[#0E2931] border-kinetic-border shadow-soft'
        }`}
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="surface-badge !text-[11px]">KinetiQ Pro Workspace</span>
            <h2 className="mt-3 text-2xl sm:text-3xl font-extrabold tracking-tight">
              Ready for your next tracked session?
            </h2>
            <p className="mt-2 max-w-xl text-sm text-kinetic-muted">
              Track repetitions, joint angles, and movement velocity live via webcam, then save
              structured reports directly to your backend.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link to="/app/workout" className="btn-primary !px-6 !py-3">
              <Play className="h-4 w-4 fill-current" />
              Quick Start Workout
            </Link>
            <button
              type="button"
              onClick={() => {
                health.recheck();
                refresh();
              }}
              className="btn-secondary-dark !px-4 !py-3"
              title="Refresh dashboard data"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </section>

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

      {/* Key Metrics — Strictly real backend values or honest empty indicators */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Today's Summary"
          value={loading ? '…' : error ? '—' : `${todaySessions.length} session${todaySessions.length === 1 ? '' : 's'}`}
          sublabel={
            error
              ? import.meta.env.DEV
                ? 'Backend unavailable'
                : 'Unavailable'
              : `${todayReps} reps logged today`
          }
          icon={Calendar}
          light={isLight}
        />
        <MetricCard
          label="Completed Sessions"
          value={loading ? '…' : error ? '—' : sessions.length}
          sublabel={
            sessions.length === 0 && !error
              ? 'No saved sessions yet'
              : import.meta.env.DEV
              ? 'From GET /api/sessions'
              : 'Saved workouts'
          }
          icon={Activity}
          light={isLight}
        />
        <MetricCard
          label="Total Repetitions"
          value={loading ? '…' : error ? '—' : totalReps}
          sublabel={
            import.meta.env.DEV ? 'Sum across saved backend history' : 'Across all saved workouts'
          }
          icon={Repeat}
          light={isLight}
        />
        <MetricCard
          label="Latest Avg Velocity"
          value={avgVelocityValue !== null ? `${avgVelocityValue} m/s` : '—'}
          sublabel={
            avgVelocityValue !== null
              ? 'From latest session report'
              : 'Available after saving a session'
          }
          icon={Gauge}
          accent
          light={isLight}
        />
      </section>

      {/* Performance Chart + Recent Activity */}
      <section className="grid gap-6 lg:grid-cols-12">
        <ChartCard
          title="Recent Session Reps & Risk Trend"
          subtitle={
            import.meta.env.DEV
              ? 'Built strictly from real backend workout history (up to 12 most recent sessions)'
              : 'From your up to 12 most recent saved sessions'
          }
          badge={import.meta.env.DEV ? 'GET /api/sessions' : 'Recent History'}
          light={isLight}
          className="lg:col-span-7"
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
                      <stop offset="5%" stopColor="#77D8D0" stopOpacity={0.42} />
                      <stop offset="95%" stopColor="#77D8D0" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={isLight ? 'rgba(16,45,53,0.08)' : 'rgba(165,232,226,0.1)'}
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: isLight ? '#4A6369' : '#B6C9CC', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: isLight ? '#4A6369' : '#B6C9CC', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#102D35',
                      borderColor: 'rgba(165,232,226,0.25)',
                      borderRadius: '12px',
                      color: '#F5FAFA',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="reps"
                    name="Repetitions"
                    stroke="#77D8D0"
                    strokeWidth={2.5}
                    fill="url(#repsArea)"
                  />
                  <Area
                    type="monotone"
                    dataKey="riskScore"
                    name="Risk Score (est.)"
                    stroke="#A5E8E2"
                    strokeDasharray="4 4"
                    strokeWidth={1.8}
                    fill="none"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>

        {/* Quick Navigation & Recent Sessions */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold">Recent Workout Activity</h3>
            {sessions.length > 0 && (
              <Link
                to="/app/history"
                className={`text-xs font-semibold ${
                  isLight ? 'text-teal-700 hover:underline' : 'text-kinetic-accent hover:underline'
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
              message="Connect to your backend server to view saved workouts."
              light={isLight}
            />
          ) : sessions.length === 0 ? (
            <div
              className={`rounded-2xl border p-5 space-y-4 ${
                isLight
                  ? 'bg-white border-kinetic-borderLight shadow-cardLight'
                  : 'bg-kinetic-card/75 border-kinetic-border'
              }`}
            >
              <p className={`text-sm ${isLight ? 'text-kinetic-inkMuted' : 'text-kinetic-muted'}`}>
                No completed workouts saved yet. Explore workspace modules below:
              </p>
              <div className="grid gap-2.5">
                <Link
                  to="/app/workout"
                  className={`flex items-center gap-3 rounded-xl border p-3 text-sm font-medium transition-colors ${
                    isLight
                      ? 'border-kinetic-borderLight hover:bg-kinetic-surface'
                      : 'border-white/10 hover:bg-white/5'
                  }`}
                >
                  <Play className="h-4 w-4 text-kinetic-accent" />
                  Live Webcam Tracking
                </Link>
                <Link
                  to="/app/chat"
                  className={`flex items-center gap-3 rounded-xl border p-3 text-sm font-medium transition-colors ${
                    isLight
                      ? 'border-kinetic-borderLight hover:bg-kinetic-surface'
                      : 'border-white/10 hover:bg-white/5'
                  }`}
                >
                  <MessageSquareText className="h-4 w-4 text-kinetic-accent" />
                  Kinetic AI Coach Chat
                </Link>
                <Link
                  to="/app/analytics"
                  className={`flex items-center gap-3 rounded-xl border p-3 text-sm font-medium transition-colors ${
                    isLight
                      ? 'border-kinetic-borderLight hover:bg-kinetic-surface'
                      : 'border-white/10 hover:bg-white/5'
                  }`}
                >
                  <BarChart3 className="h-4 w-4 text-kinetic-accent" />
                  Analytics & Reports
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
    </div>
  );
}
