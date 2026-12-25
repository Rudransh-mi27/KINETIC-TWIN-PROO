export default function MetricCard({
  label,
  value,
  sublabel,
  icon: Icon,
  accent = false,
  light = false,
}) {
  const baseClass = light
    ? 'bg-white border border-kinetic-borderLight text-kinetic-ink shadow-cardLight'
    : 'bg-kinetic-card/90 border border-kinetic-border text-kinetic-text shadow-soft';

  return (
    <div
      className={`rounded-2xl p-5 transition-all duration-200 hover:-translate-y-0.5 ${baseClass} ${
        accent && !light ? 'ring-1 ring-kinetic-accent/30' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className={`text-xs font-semibold uppercase tracking-wider ${
            light ? 'text-kinetic-inkMuted' : 'text-kinetic-muted'
          }`}
        >
          {label}
        </span>
        {Icon && (
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
              light
                ? 'bg-kinetic-bg/5 text-kinetic-secondary'
                : 'bg-kinetic-accent/15 text-kinetic-accent'
            }`}
          >
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>

      <p className="mt-3 font-mono text-2xl sm:text-3xl font-semibold tracking-tight">{value}</p>

      {sublabel && (
        <p
          className={`mt-1.5 text-xs ${
            light ? 'text-kinetic-inkMuted' : 'text-kinetic-muted'
          }`}
        >
          {sublabel}
        </p>
      )}
    </div>
  );
}
