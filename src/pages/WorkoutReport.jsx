import { useEffect, useState } from 'react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Gauge,
  Repeat,
  ShieldAlert,
  TrendingDown,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
import MetricCard from '../components/MetricCard';
import ChartCard from '../components/ChartCard';
import StatePanel from '../components/StatePanel';
import WorkoutCard from '../components/WorkoutCard';
import { getSessionReport } from '../services/api';
import { useSessions } from '../hooks/useSessions';
import {
  capitalize,
  formatAlertType,
  formatDate,
  formatDuration,
  getRiskBadgeClasses,
  getRiskBadgeClassesLight,
  getRiskLevelFromScore,
  getStatusDotClass,
} from '../utils/formatters';

export default function WorkoutReport() {
  const { id } = useParams();
  const { isLight } = useOutletContext();
  const { sessions, loading: sessionsLoading, error: sessionsError } = useSessions();

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await getSessionReport(id);
        if (active) setReport(data);
      } catch (err) {
        if (active) {
          setReport(null);
          setError(err?.message || 'Unable to retrieve this workout report.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [id]);

  // If navigated to /app/reports without an ID, display a clean report picker
  if (!id) {
    if (sessionsLoading) {
      return <StatePanel type="loading" title="Loading available reports…" light={isLight} />;
    }
    if (sessionsError) {
      return (
        <StatePanel
          type="error"
          title="Unable to load reports list"
          message={sessionsError}
          light={isLight}
        />
      );
    }
    if (sessions.length === 0) {
      return (
        <StatePanel
          type="empty"
          title="No workout reports available yet"
          message={
            import.meta.env.DEV
              ? 'Once you save a live workout session to POST /api/sessions, its detailed report will be accessible here.'
              : 'Save a live workout session to view its detailed report here.'
          }
          action={
            <Link to="/app/workout" className="btn-primary !py-2.5">
              Start Live Workout
            </Link>
          }
          light={isLight}
        />
      );
    }

    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-lg font-bold">Select a Workout Report</h2>
          <p className={`text-xs mt-1 ${isLight ? 'text-kinetic-inkMuted' : 'text-kinetic-muted'}`}>
            {import.meta.env.DEV ? (
              <>
                Choose a saved session below to load its full backend report from{' '}
                <code className="font-mono">GET /api/sessions/:id/report</code>.
              </>
            ) : (
              'Choose a saved session below to view its detailed performance report.'
            )}
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sessions.map((s) => (
            <WorkoutCard key={s.id} session={s} light={isLight} />
          ))}
        </div>
      </div>
    );
  }

  if (loading) {
    return <StatePanel type="loading" title="Loading detailed workout report…" light={isLight} />;
  }

  if (error) {
    return (
      <StatePanel
        type="error"
        title="Could not load report"
        message={error}
        action={
          <Link to="/app/history" className="btn-primary !py-2.5">
            Back to Workout History
          </Link>
        }
        light={isLight}
      />
    );
  }

  if (!report) return null;

  const riskLevel = report.riskLevel || getRiskLevelFromScore(report.riskScore);
  const badgeClasses = isLight
    ? getRiskBadgeClassesLight(riskLevel)
    : getRiskBadgeClasses(riskLevel);

  const chartData = Array.isArray(report.reps)
    ? report.reps.map((r) => ({
        rep: `R${r.repNumber}`,
        velocity: r.velocity,
      }))
    : [];

  const cardSurface = isLight
    ? 'bg-white border-kinetic-borderLight text-kinetic-ink shadow-cardLight'
    : 'bg-kinetic-card/85 border-kinetic-border text-kinetic-text shadow-soft';

  return (
    <div className="space-y-6">
      {/* Back navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/app/history"
          className={`inline-flex items-center gap-2 text-xs font-semibold transition-colors ${
            isLight
              ? 'text-kinetic-inkMuted hover:text-kinetic-ink'
              : 'text-kinetic-muted hover:text-kinetic-accentLight'
          }`}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Workout History
        </Link>
        <span className={`font-mono text-[11px] ${isLight ? 'text-kinetic-inkMuted' : 'text-kinetic-muted'}`}>ID: {report.id}</span>
      </div>

      {/* Session Header */}
      <section className={`rounded-3xl border p-6 sm:p-7 ${cardSurface}`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className={`text-xs font-semibold uppercase tracking-wider ${isLight ? 'text-kinetic-inkMuted' : 'text-kinetic-accent'}`}>
              Detailed Workout Report
            </p>
            <h2 className="mt-1.5 text-2xl sm:text-3xl font-extrabold tracking-tight">
              {capitalize(report.exercise)} Session
            </h2>
            <p className={`mt-1 text-xs ${isLight ? 'text-kinetic-inkMuted' : 'text-kinetic-muted'}`}>
              Recorded {formatDate(report.createdAt)}
            </p>
          </div>

          <span
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-bold capitalize ${badgeClasses}`}
          >
            Risk Level: {riskLevel} ({report.riskScore ?? '—'}/100 est.)
          </span>
        </div>

        {/* Backend-generated summary */}
        {report.summary && (
          <div
            className={`mt-5 rounded-2xl border p-4 text-sm leading-relaxed ${
              isLight
                ? 'border-kinetic-borderLight bg-kinetic-surface text-kinetic-ink'
                : 'border-kinetic-accent/25 bg-kinetic-bg/70 text-kinetic-text'
            }`}
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider text-kinetic-accent mb-1">
              Session Insight Summary
            </p>
            <p>{report.summary}</p>
          </div>
        )}
      </section>

      {/* Non-medical disclaimer */}
      <div
        className={`flex items-start gap-2.5 rounded-2xl border p-4 text-xs leading-relaxed ${
          isLight
            ? 'border-amber-200 bg-amber-50 text-amber-900'
            : 'border-amber-400/30 bg-amber-500/10 text-amber-200'
        }`}
      >
        <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-amber-400" />
        <span>
          <strong>Application Estimate Disclaimer:</strong> Risk scores, risk levels (low &lt; 35,
          moderate 35–64, high ≥ 65), and posture alerts are application estimates computed from 2D
          webcam data. They are <strong>not medical diagnoses</strong> or clinically validated
          injury assessments.
        </span>
      </div>

      {/* Metrics */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Total Repetitions"
          value={report.totalReps ?? '—'}
          sublabel={`Exercise: ${capitalize(report.exercise)}`}
          icon={Repeat}
          light={isLight}
        />
        <MetricCard
          label="Duration"
          value={formatDuration(report.durationSec)}
          sublabel={`${report.durationSec ?? '—'} seconds`}
          icon={Clock}
          light={isLight}
        />
        <MetricCard
          label="Average Velocity"
          value={typeof report.avgVelocity === 'number' ? `${report.avgVelocity} m/s` : '—'}
          sublabel={`Baseline: ${report.baselineVelocity ?? '—'} m/s`}
          icon={Gauge}
          accent
          light={isLight}
        />
        <MetricCard
          label="Velocity Drop"
          value={typeof report.velocityDropPct === 'number' ? `${report.velocityDropPct}%` : '—'}
          sublabel={
            report.fatigueDetected
              ? `Fatigue detected at rep ${report.fatigueAtRep ?? '—'}`
              : 'Fatigue not detected'
          }
          icon={TrendingDown}
          light={isLight}
        />
      </section>

      {/* Chart + Alerts */}
      <section className="grid gap-6 lg:grid-cols-12">
        <ChartCard
          title="Velocity Curve by Repetition"
          subtitle="Backend-reported repetition velocities vs. baseline"
          badge={report.fatigueDetected ? `Fatigue @ Rep ${report.fatigueAtRep}` : 'Consistent'}
          light={isLight}
          className="lg:col-span-7"
        >
          {chartData.length === 0 ? (
            <StatePanel type="empty" title="No rep velocity records" light={isLight} />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 10, right: 16, left: -14, bottom: 0 }}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={isLight ? 'rgba(16,45,53,0.08)' : 'rgba(165,232,226,0.1)'}
                  />
                  <XAxis
                    dataKey="rep"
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
                      backgroundColor: '#171B18',
                      borderColor: 'rgba(216,247,64,0.35)',
                      borderRadius: '12px',
                      color: '#F5FAFA',
                      fontSize: '12px',
                    }}
                  />
                  {typeof report.baselineVelocity === 'number' && (
                    <ReferenceLine
                      y={report.baselineVelocity}
                      stroke="#F3F4EF"
                      strokeDasharray="4 4"
                    />
                  )}
                  <Line
                    type="monotone"
                    dataKey="velocity"
                    name="Velocity (m/s)"
                    stroke="#D8F740"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#F3F4EF', stroke: '#0E110F', strokeWidth: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>

        <div className={`rounded-2xl border p-5 sm:p-6 lg:col-span-5 ${cardSurface}`}>
          <h3 className="text-base font-bold">Session Alerts</h3>
          <p className={`mt-1 text-xs ${isLight ? 'text-kinetic-inkMuted' : 'text-kinetic-muted'}`}>
            Recorded posture & fatigue indicators for this session
          </p>

          <div className="mt-4 space-y-2.5 max-h-64 overflow-y-auto pr-1">
            {!Array.isArray(report.alerts) || report.alerts.length === 0 ? (
              <div
                className={`flex items-center gap-2.5 rounded-xl border p-4 text-xs ${
                  isLight
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-emerald-400/25 bg-emerald-500/10 text-emerald-200'
                }`}
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>No posture or fatigue alerts were recorded for this session.</span>
              </div>
            ) : (
              report.alerts.map((alert, idx) => (
                <div
                  key={`${alert.repNumber}-${alert.type}-${idx}`}
                  className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-xs ${
                    isLight
                      ? 'border-amber-200 bg-amber-50 text-amber-950'
                      : 'border-amber-400/30 bg-amber-500/10 text-amber-100'
                  }`}
                >
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-400" />
                  <div>
                    <p className="font-semibold">
                      Rep #{alert.repNumber} · {formatAlertType(alert.type)}
                    </p>
                    <p className="mt-0.5 opacity-90">{alert.message}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Repetition-wise measurements table */}
      <section className={`overflow-hidden rounded-2xl border ${cardSurface}`}>
        <div className="border-b border-kinetic-border px-5 py-4 sm:px-6">
          <h3 className="text-base font-bold">Repetition-Wise Measurements</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr
                className={`border-b uppercase tracking-wider ${
                  isLight
                    ? 'border-kinetic-borderLight bg-kinetic-surface text-kinetic-inkMuted'
                    : 'border-kinetic-border bg-white/[0.03] text-kinetic-muted'
                }`}
              >
                <th className="py-3 px-5 font-semibold">Rep</th>
                <th className="py-3 px-4 font-semibold">Min Knee θ</th>
                <th className="py-3 px-4 font-semibold">Max Back Tilt</th>
                <th className="py-3 px-4 font-semibold">Eccentric</th>
                <th className="py-3 px-4 font-semibold">Concentric</th>
                <th className="py-3 px-4 font-semibold">Velocity</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-5 font-semibold">Alert</th>
              </tr>
            </thead>
            <tbody
              className={`divide-y font-mono ${
                isLight ? 'divide-kinetic-borderLight' : 'divide-white/5'
              }`}
            >
              {Array.isArray(report.reps) && report.reps.length > 0 ? (
                report.reps.map((rep) => (
                  <tr key={rep.repNumber}>
                    <td className="py-3 px-5 font-semibold">#{rep.repNumber}</td>
                    <td className="py-3 px-4">{rep.minKneeAngle}°</td>
                    <td className="py-3 px-4">{rep.maxBackTilt}°</td>
                    <td className="py-3 px-4">{rep.eccentricSec}s</td>
                    <td className="py-3 px-4">{rep.concentricSec}s</td>
                    <td className="py-3 px-4">{rep.velocity} m/s</td>
                    <td className="py-3 px-4 font-sans capitalize">
                      <span className="inline-flex items-center gap-1.5">
                        <span className={`h-2 w-2 rounded-full ${getStatusDotClass(rep.status)}`} />
                        {rep.status}
                      </span>
                    </td>
                    <td className={`py-3 px-5 font-sans ${isLight ? 'text-kinetic-inkMuted' : 'text-kinetic-muted'}`}>
                      {rep.alert || '—'}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className={`py-6 text-center font-sans ${isLight ? 'text-kinetic-inkMuted' : 'text-kinetic-muted'}`}>
                    No repetition breakdown available.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
