import { useMemo, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import StatePanel from '../components/StatePanel';
import WorkoutCard from '../components/WorkoutCard';
import { useSessions } from '../hooks/useSessions';
import {
  capitalize,
  formatDate,
  formatDuration,
  getRiskBadgeClasses,
  getRiskBadgeClassesLight,
  getRiskLevelFromScore,
} from '../utils/formatters';

export default function WorkoutHistory() {
  const { isLight } = useOutletContext();
  const { sessions, count, loading, error, refresh } = useSessions();
  const [filterExercise, setFilterExercise] = useState('all');

  const filteredSessions = useMemo(() => {
    if (filterExercise === 'all') return sessions;
    return sessions.filter((s) => s.exercise === filterExercise);
  }, [sessions, filterExercise]);

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div
        className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-4 sm:p-5 ${
          isLight
            ? 'bg-white border-kinetic-borderLight shadow-cardLight'
            : 'bg-kinetic-card/85 border-kinetic-border'
        }`}
      >
        <div>
          <h2 className="text-base font-bold">Workout History</h2>
          <p className={`text-xs mt-0.5 ${isLight ? 'text-kinetic-inkMuted' : 'text-kinetic-muted'}`}>
            {loading
              ? 'Loading sessions…'
              : error
              ? import.meta.env.DEV
                ? 'Could not reach GET /api/sessions'
                : 'Unable to load saved sessions right now'
              : `${count} total saved session${count === 1 ? '' : 's'}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {['all', 'squat', 'pushup', 'deadlift', 'bicepCurl'].map((ex) => {
            const active = filterExercise === ex;
            return (
              <button
                key={ex}
                type="button"
                onClick={() => setFilterExercise(ex)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? isLight
                      ? 'bg-kinetic-bg text-kinetic-accent border-kinetic-bg'
                      : 'bg-kinetic-accent/20 text-kinetic-accentLight border-kinetic-accent/40'
                    : isLight
                    ? 'border-kinetic-borderLight text-kinetic-inkMuted hover:bg-kinetic-surface'
                    : 'border-white/10 text-kinetic-muted hover:bg-white/5'
                }`}
              >
                {ex === 'all' ? 'All' : capitalize(ex)}
              </button>
            );
          })}

          <button
            type="button"
            onClick={refresh}
            className={`rounded-full border p-2 transition-colors ${
              isLight
                ? 'border-kinetic-borderLight text-kinetic-inkMuted hover:bg-kinetic-surface'
                : 'border-white/10 text-kinetic-muted hover:bg-white/10 hover:text-kinetic-text'
            }`}
            title="Refresh history"
            aria-label="Refresh workout history"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Data States */}
      {loading ? (
        <StatePanel type="loading" title="Fetching workout history…" light={isLight} />
      ) : error ? (
        <StatePanel
          type="error"
          title="Unable to load workout history"
          message={error}
          action={
            <button type="button" onClick={refresh} className="btn-primary !py-2.5">
              Retry
            </button>
          }
          light={isLight}
        />
      ) : filteredSessions.length === 0 ? (
        <StatePanel
          type="empty"
          title={sessions.length === 0 ? 'No saved sessions yet' : 'No matching sessions'}
          message={
            sessions.length === 0
              ? import.meta.env.DEV
                ? 'Complete a live workout session and save it to POST /api/sessions to see it listed here.'
                : 'Complete and save a live workout session to see it listed here.'
              : `No saved workouts match the "${filterExercise}" filter.`
          }
          action={
            sessions.length === 0 ? (
              <Link to="/app/workout" className="btn-primary !py-2.5">
                Start Live Workout
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setFilterExercise('all')}
                className="btn-secondary-dark !py-2"
              >
                Show All
              </button>
            )
          }
          light={isLight}
        />
      ) : (
        <>
          {/* Mobile Card Layout */}
          <div className="grid gap-3 md:hidden">
            {filteredSessions.map((session) => (
              <WorkoutCard key={session.id} session={session} light={isLight} />
            ))}
          </div>

          {/* Desktop / Tablet Data Table */}
          <div
            className={`hidden md:block overflow-hidden rounded-2xl border ${
              isLight
                ? 'bg-white border-kinetic-borderLight shadow-cardLight'
                : 'bg-kinetic-card/80 border-kinetic-border shadow-soft'
            }`}
          >
            <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr
                  className={`border-b text-xs uppercase tracking-wider ${
                    isLight
                      ? 'border-kinetic-borderLight bg-kinetic-surface text-kinetic-inkMuted'
                      : 'border-kinetic-border bg-white/[0.03] text-kinetic-muted'
                  }`}
                >
                  <th className="py-3.5 px-5 font-semibold">Exercise</th>
                  <th className="py-3.5 px-4 font-semibold">Reps</th>
                  <th className="py-3.5 px-4 font-semibold">Duration</th>
                  <th className="py-3.5 px-4 font-semibold">Risk Score (est.)</th>
                  <th className="py-3.5 px-4 font-semibold">Fatigue</th>
                  <th className="py-3.5 px-4 font-semibold">Date</th>
                  <th className="py-3.5 px-5 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody
                className={`divide-y ${
                  isLight ? 'divide-kinetic-borderLight' : 'divide-white/5'
                }`}
              >
                {filteredSessions.map((session) => {
                  const level = session.riskLevel || getRiskLevelFromScore(session.riskScore);
                  const badge = isLight
                    ? getRiskBadgeClassesLight(level)
                    : getRiskBadgeClasses(level);

                  return (
                    <tr
                      key={session.id}
                      className={`transition-colors ${
                        isLight ? 'hover:bg-kinetic-surface/60' : 'hover:bg-white/[0.03]'
                      }`}
                    >
                      <td className="py-4 px-5 font-semibold">
                        {capitalize(session.exercise)}
                      </td>
                      <td className="py-4 px-4 font-mono">{session.totalReps ?? '—'}</td>
                      <td className="py-4 px-4 font-mono text-xs">
                        {typeof session.durationSec === 'number'
                          ? formatDuration(session.durationSec)
                          : '—'}
                      </td>
                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${badge}`}
                        >
                          <span className="font-mono">{session.riskScore ?? '—'}</span>
                          <span>({level})</span>
                        </span>
                      </td>
                      <td className="py-4 px-4 text-xs font-medium">
                        {session.fatigueDetected ? (
                          <span className="inline-flex items-center gap-1 text-amber-400">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            Detected
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-emerald-400">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            None
                          </span>
                        )}
                      </td>
                      <td
                        className={`py-4 px-4 text-xs ${
                          isLight ? 'text-kinetic-inkMuted' : 'text-kinetic-muted'
                        }`}
                      >
                        {formatDate(session.createdAt)}
                      </td>
                      <td className="py-4 px-5 text-right">
                        <Link
                          to={`/app/reports/${encodeURIComponent(session.id)}`}
                          className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                            isLight
                              ? 'border-teal-600/30 text-teal-700 hover:bg-teal-50'
                              : 'border-kinetic-accent/35 text-kinetic-accentLight hover:bg-kinetic-accent/15'
                          }`}
                        >
                          View Report
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </div>
        </>
      )}

      <p className={`text-xs ${isLight ? 'text-kinetic-inkMuted' : 'text-kinetic-muted'}`}>
        Note: Duration is included when returned by the summary endpoint; detailed duration and
        repetition breakdowns are always shown inside each session report. Risk scores are
        application estimates, not medical diagnoses.
      </p>
    </div>
  );
}
