import { Link } from 'react-router-dom';
import { ArrowUpRight, AlertTriangle, CheckCircle2 } from 'lucide-react';
import {
  capitalize,
  formatDate,
  getRiskBadgeClasses,
  getRiskBadgeClassesLight,
  getRiskLevelFromScore,
} from '../utils/formatters';

export default function WorkoutCard({ session, light = false }) {
  const riskLevel = session.riskLevel || getRiskLevelFromScore(session.riskScore);
  const badgeClasses = light
    ? getRiskBadgeClassesLight(riskLevel)
    : getRiskBadgeClasses(riskLevel);

  return (
    <div
      className={`group rounded-2xl border p-4 sm:p-5 transition-all duration-200 hover:-translate-y-0.5 ${
        light
          ? 'bg-white border-kinetic-borderLight text-kinetic-ink hover:border-teal-500/35 shadow-cardLight'
          : 'bg-kinetic-card/80 border-kinetic-border text-kinetic-text hover:bg-kinetic-cardHover shadow-soft'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-bold tracking-tight">{capitalize(session.exercise)}</p>
          <p
            className={`mt-0.5 text-xs ${
              light ? 'text-kinetic-inkMuted' : 'text-kinetic-muted'
            }`}
          >
            {formatDate(session.createdAt)}
          </p>
        </div>
        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${badgeClasses}`}
        >
          {riskLevel} risk
        </span>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-1.5 sm:gap-2 text-xs">
        <div
          className={`rounded-xl px-2.5 sm:px-3 py-2 sm:py-2.5 min-w-0 ${
            light ? 'bg-luxe-stone' : 'bg-white/[0.04]'
          }`}
        >
          <span className={`block text-[10px] sm:text-[11px] ${light ? 'text-luxe-inkMuted' : 'text-luxe-muted'}`}>Reps</span>
          <p className="mt-1 font-mono font-semibold text-sm">{session.totalReps ?? '—'}</p>
        </div>
        <div
          className={`rounded-xl px-2.5 sm:px-3 py-2 sm:py-2.5 min-w-0 ${
            light ? 'bg-luxe-stone' : 'bg-white/[0.04]'
          }`}
        >
          <span className={`block text-[10px] sm:text-[11px] ${light ? 'text-luxe-inkMuted' : 'text-luxe-muted'}`}>Score</span>
          <p className="mt-1 font-mono font-semibold text-sm">{session.riskScore ?? '—'}</p>
        </div>
        <div
          className={`rounded-xl px-2.5 sm:px-3 py-2 sm:py-2.5 min-w-0 ${
            light ? 'bg-luxe-stone' : 'bg-white/[0.04]'
          }`}
        >
          <span className={`block text-[10px] sm:text-[11px] ${light ? 'text-luxe-inkMuted' : 'text-luxe-muted'}`}>Fatigue</span>
          <p className="mt-1 font-semibold inline-flex items-center gap-1 whitespace-nowrap">
            {session.fatigueDetected ? (
              <>
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                <span>Yes</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span>No</span>
              </>
            )}
          </p>
        </div>
      </div>

      <div className="mt-4 flex justify-end">
        <Link
          to={`/app/reports/${encodeURIComponent(session.id)}`}
          className={`inline-flex items-center gap-1 text-xs font-semibold transition-colors ${
            light
              ? 'text-teal-700 hover:text-kinetic-ink'
              : 'text-kinetic-accent hover:text-kinetic-accentLight'
          }`}
        >
          View Report
          <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
      </div>
    </div>
  );
}
