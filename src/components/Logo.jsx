/**
 * Clean geometric brand mark for KineticTwin Pro.
 * Dual-ring kinetic node silhouette representing movement intelligence & digital twin pose tracking.
 */
export default function Logo({ variant = 'dark', size = 'md' }) {
  const isLight = variant === 'light';
  const dim = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-lg';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${dim} rounded-xl flex items-center justify-center border transition-colors ${
          isLight
            ? 'bg-kinetic-bg border-kinetic-bg/10 text-kinetic-accent shadow-sm'
            : 'bg-kinetic-accent/15 border-kinetic-accent/35 text-kinetic-accent'
        }`}
      >
        <svg viewBox="0 0 28 28" className="h-5 w-5" fill="none" aria-hidden="true">
          <path
            d="M14 4.5V23.5M14 11L7.5 7.5M14 11L20.5 7.5M14 17.5L8.5 22M14 17.5L19.5 22"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="14" cy="4.5" r="2" fill="currentColor" />
          <circle cx="14" cy="11" r="2" fill={isLight ? '#A5E8E2' : '#F5FAFA'} />
          <circle cx="14" cy="17.5" r="1.8" fill="currentColor" />
          <circle cx="7.5" cy="7.5" r="1.6" fill="currentColor" opacity="0.85" />
          <circle cx="20.5" cy="7.5" r="1.6" fill="currentColor" opacity="0.85" />
        </svg>
      </div>
      <div className="flex flex-col leading-none">
        <span
          className={`${textSize} font-bold tracking-tight ${
            isLight ? 'text-kinetic-ink' : 'text-kinetic-text'
          }`}
        >
          KineticTwin{' '}
          <span className={isLight ? 'text-teal-600 font-semibold' : 'text-kinetic-accent font-semibold'}>
            Pro
          </span>
        </span>
      </div>
    </div>
  );
}
