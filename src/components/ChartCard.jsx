export default function ChartCard({
  title,
  subtitle,
  badge,
  children,
  light = false,
  className = '',
}) {
  return (
    <div
      className={`rounded-2xl border p-5 sm:p-6 ${
        light
          ? 'bg-white border-kinetic-borderLight text-kinetic-ink shadow-cardLight'
          : 'bg-kinetic-card/85 border-kinetic-border text-kinetic-text shadow-soft'
      } ${className}`}
    >
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-bold tracking-tight">{title}</h3>
          {subtitle && (
            <p
              className={`mt-1 text-xs ${
                light ? 'text-kinetic-inkMuted' : 'text-kinetic-muted'
              }`}
            >
              {subtitle}
            </p>
          )}
        </div>
        {badge && (
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
              light
                ? 'border-kinetic-borderLight bg-kinetic-surface text-kinetic-secondary'
                : 'border-kinetic-accent/25 bg-kinetic-accent/10 text-kinetic-accentLight'
            }`}
          >
            {badge}
          </span>
        )}
      </div>
      <div className="w-full">{children}</div>
    </div>
  );
}
