import { AlertCircle, Inbox, Loader2 } from 'lucide-react';

export default function StatePanel({
  type = 'empty', // 'loading' | 'empty' | 'error'
  title,
  message,
  action,
  light = false,
}) {
  const Icon = type === 'loading' ? Loader2 : type === 'error' ? AlertCircle : Inbox;

  const iconBg =
    type === 'error'
      ? light
        ? 'bg-rose-50 text-rose-600 border-rose-200'
        : 'bg-rose-500/15 text-rose-300 border-rose-400/30'
      : light
      ? 'bg-kinetic-bg/5 text-kinetic-secondary border-kinetic-borderLight'
      : 'bg-kinetic-accent/10 text-kinetic-accent border-kinetic-accent/25';

  return (
    <div
      className={`flex flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-12 text-center ${
        light
          ? 'bg-white/70 border-kinetic-ink/15 text-kinetic-ink'
          : 'bg-kinetic-card/45 border-kinetic-border text-kinetic-text'
      }`}
    >
      <div className={`flex h-12 w-12 items-center justify-center rounded-2xl border ${iconBg}`}>
        <Icon className={`h-5 w-5 ${type === 'loading' ? 'animate-spin' : ''}`} />
      </div>
      <h3 className="mt-4 text-base font-bold">{title}</h3>
      {message && (
        <p
          className={`mt-1.5 max-w-md text-sm leading-relaxed ${
            light ? 'text-kinetic-inkMuted' : 'text-kinetic-muted'
          }`}
        >
          {message}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
