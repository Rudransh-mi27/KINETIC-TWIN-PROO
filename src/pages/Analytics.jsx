import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  Activity,
  Clock,
  Gauge,
  Repeat,
  TrendingDown,
  AlertTriangle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
import MetricCard from '../components/MetricCard';
import ChartCard from '../components/ChartCard';
import StatePanel from '../components/StatePanel';
import { useSessions } from '../hooks/useSessions';
import { getSessionReport } from '../services/api';
import { capitalize, formatDate, formatDuration } from '../utils/formatters';

export default function Analytics() {
  const { isLight } = useOutletContext();
  const { sessions, loading: sessionsLoading, error: sessionsError } = useSessions();

  const [selectedId, setSelectedId] = useState('');
  const [report, setReport] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState(null);

  useEffect(() => {
    if (sessions.length > 0 && !selectedId) {
      setSelectedId(sessions[0].id);
    }
  }, [sessions, selectedId]);

  useEffect(() => {
    let active = true;
    const loadReport = async () => {
      if (!selectedId) {
        setReport(null);
        return;
      }
      setReportLoading(true);
      setReportError(null);
      try {
        const data = await getSessionReport(selectedId);
        if (active) setReport(data);
      } catch (err) {
        if (active) {
          setReport(null);
          setReportError(err?.message || 'Unable to load analytics report for this session.');
        }
      } finally {
        if (active) setReportLoading(false);
      }
    };
    loadReport();
    return () => {
      active = false;
    };
  }, [selectedId]);

  if (sessionsLoading) {
    return <StatePanel type="loading" title="Loading workout sessions…" light={isLight} />;
  }

  if (sessionsError) {
    return (
      <StatePanel
        type="error"
        title="Backend analytics unavailable"
        message={sessionsError}
        action={
          <Link to="/app/workout" className="btn-primary !py-2.5">
            Go to Live Workout
          </Link>
        }
        light={isLight}
      />
    );
  }

  if (sessions.length === 0) {
    return (
      <StatePanel
        type="empty"
        title="No workout sessions to analyze yet"
        message={
          import.meta.env.DEV
            ? 'Record and save a workout session to POST /api/sessions. Real velocity, fatigue, and joint-angle charts will appear here automatically.'
            : 'Record and save a workout session to see your velocity, fatigue, and joint-angle charts here.'
        }
        action={
          <Link to="/app/workout" className="btn-primary !py-2.5">
            Start a Workout
          </Link>
        }
        light={isLight}
      />
    );
  }

  const repsData = Array.isArray(report?.reps)
    ? report.reps.map((r) => ({
        rep: `R${r.repNumber}`,
        velocity: r.velocity,
        minKneeAngle: r.minKneeAngle,
        maxBackTilt: r.maxBackTilt,
        eccentricSec: r.eccentricSec,
        concentricSec: r.concentricSec,
      }))
    : [];

  return (
    <div className="space-y-6">
      {/* Session Selector */}
      <div
        className={`flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border p-4 sm:p-5 ${
          isLight
            ? 'bg-white border-kinetic-borderLight shadow-cardLight'
            : 'bg-kinetic-card/85 border-kinetic-border'
        }`}
      >
        <div>
          <h2 className="text-base font-bold">Session Performance Analytics</h2>
          <p className={`text-xs ${isLight ? 'text-kinetic-inkMuted' : 'text-kinetic-muted'}`}>
            Select a saved session to inspect backend-computed velocity, drop percentage, and rep metrics.
          </p>
        </div>

        <select
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          aria-label="Select workout session"
          className={`rounded-xl border px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-kinetic-accent/40 ${
            isLight
              ? 'border-kinetic-borderLight bg-kinetic-surface text-kinetic-ink'
              : 'border-kinetic-border bg-[#0E2830] text-kinetic-text'
          }`}
        >
          {sessions.map((s) => (
            <option key={s.id} value={s.id}>
              {capitalize(s.exercise)} · {s.totalReps} reps · {formatDate(s.createdAt)}
            </option>
          ))}
        </select>
      </div>

      {reportLoading ? (
        <StatePanel type="loading" title="Loading detailed report…" light={isLight} />
      ) : reportError ? (
        <StatePanel type="error" title="Could not load session report" message={reportError} light={isLight} />
      ) : report ? (
        <>
          {/* Summary Insight */}
          {report.summary && (
            <div
              className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${
                isLight
                  ? 'bg-kinetic-bg text-kinetic-text border-kinetic-bg'
                  : 'bg-gradient-to-r from-[#173E46] to-[#1B424A] border-kinetic-accent/25'
              }`}
            >
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-kinetic-accent">
                  Backend-Calculated Summary
                </p>
                <p className="mt-1 text-sm sm:text-base font-medium text-kinetic-text">
                  {report.summary}
                </p>
              </div>
              <Link
                to={`/app/reports/${encodeURIComponent(report.id)}`}
                className="btn-secondary-dark !px-4 !py-2 !text-xs shrink-0"
              >
                Open Full Report
              </Link>
            </div>
          )}

          {/* Metric Strip */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
                  : 'No fatigue drop flagged'
              }
              icon={TrendingDown}
              light={isLight}
            />
            <MetricCard
              label="Total Repetitions"
              value={report.totalReps ?? '—'}
              sublabel={`Exercise: ${capitalize(report.exercise)}`}
              icon={Repeat}
              light={isLight}
            />
            <MetricCard
              label="Workout Duration"
              value={formatDuration(report.durationSec)}
              sublabel={`Risk level: ${capitalize(report.riskLevel || '—')} (${report.riskScore ?? '—'})`}
              icon={Clock}
              light={isLight}
            />
          </div>

          {/* Charts Grid */}
          <div className="grid gap-6 lg:grid-cols-2">
            <ChartCard
              title="Repetition-Wise Velocity Trend"
              subtitle="Estimated concentric velocity (m/s) across each saved repetition"
              badge={report.fatigueDetected ? `Fatigue @ Rep ${report.fatigueAtRep}` : 'Steady'}
              light={isLight}
            >
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={repsData} margin={{ top: 10, right: 16, left: -14, bottom: 0 }}>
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
                        backgroundColor: '#102D35',
                        borderColor: 'rgba(165,232,226,0.25)',
                        borderRadius: '12px',
                        color: '#F5FAFA',
                        fontSize: '12px',
                      }}
                    />
                    {typeof report.baselineVelocity === 'number' && (
                      <ReferenceLine
                        y={report.baselineVelocity}
                        stroke="#A5E8E2"
                        strokeDasharray="4 4"
                        label={{
                          value: 'Baseline',
                          position: 'insideTopRight',
                          fill: '#A5E8E2',
                          fontSize: 10,
                        }}
                      />
                    )}
                    <Line
                      type="monotone"
                      dataKey="velocity"
                      name="Velocity (m/s)"
                      stroke="#77D8D0"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: '#F5FAFA', stroke: '#102D35', strokeWidth: 2 }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              title="Joint Angle & Back Tilt Overview"
              subtitle="Minimum knee angle (°) vs. estimated max back tilt (°) per repetition"
              badge="atan2 estimates"
              light={isLight}
            >
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={repsData} margin={{ top: 10, right: 16, left: -14, bottom: 0 }}>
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
                        backgroundColor: '#102D35',
                        borderColor: 'rgba(165,232,226,0.25)',
                        borderRadius: '12px',
                        color: '#F5FAFA',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="minKneeAngle" name="Min Knee Angle (°)" fill="#77D8D0" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="maxBackTilt" name="Max Back Tilt (°)" fill="#FBBF24" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              title="Phase Tempo Breakdown"
              subtitle="Eccentric vs. concentric duration (seconds) for each rep"
              badge="Tempo"
              light={isLight}
              className="lg:col-span-2"
            >
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={repsData} margin={{ top: 10, right: 16, left: -14, bottom: 0 }}>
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
                        backgroundColor: '#102D35',
                        borderColor: 'rgba(165,232,226,0.25)',
                        borderRadius: '12px',
                        color: '#F5FAFA',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="eccentricSec" name="Eccentric (s)" fill="#A5E8E2" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="concentricSec" name="Concentric (s)" fill="#2B7A83" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>

          {/* Disclaimer */}
          <p
            className={`flex items-start gap-2 text-xs ${
              isLight ? 'text-kinetic-inkMuted' : 'text-kinetic-muted'
            }`}
          >
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
            <span>
              Risk scores and posture indicators shown above are application estimates calculated
              from 2D webcam landmarks and are not medical diagnoses.
            </span>
          </p>
        </>
      ) : (
        <StatePanel
          type="empty"
          title="Select a session"
          message="Choose a saved workout session from the selector above."
          icon={Activity}
          light={isLight}
        />
      )}
    </div>
  );
}
