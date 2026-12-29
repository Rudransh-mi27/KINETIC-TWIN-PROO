/**
 * Official brand mark for KinetiQ Pro.
 */
export default function Logo({ variant = 'dark', size = 'md', luxe = false }) {
  const isLight = variant === 'light';
  const dim = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-lg';

  const textClasses = luxe
    ? isLight
      ? 'text-luxe-ink'
      : 'text-luxe-stone'
    : isLight
    ? 'text-kinetic-ink'
    : 'text-kinetic-text';

  const accentClasses = luxe
    ? isLight
      ? 'text-luxe-inkMuted font-semibold'
      : 'text-luxe-lime font-semibold'
    : isLight
    ? 'text-teal-600 font-semibold'
    : 'text-kinetic-accent font-semibold';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <img
        src="/logo.png"
        alt="KinetiQ Pro logo"
        className={`${dim} rounded-xl object-cover shrink-0 ${
          isLight
            ? 'ring-1 ring-black/10 shadow-sm'
            : 'ring-1 ring-white/15'
        }`}
      />
      <div className="flex flex-col leading-none">
        <span className={`${textSize} font-bold tracking-tight ${textClasses}`}>
          KinetiQ{' '}
          <span className={accentClasses}>
            Pro
          </span>
        </span>
      </div>
    </div>
  );
}
