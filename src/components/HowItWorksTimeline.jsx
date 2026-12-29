import { useEffect, useRef, useState } from 'react';
import { RevealLine } from './ScrollEffects';

/**
 * Scroll-driven vertical glowing timeline for "How It Works".
 * A Volt Lime beam + glowing orb travels down the center rail as you scroll,
 * lighting up alternating left/right steps with oversized step numerals.
 */
export default function HowItWorksTimeline({ steps }) {
  const sectionRef = useRef(null);
  const trackRef = useRef(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let rafId = null;

    const compute = () => {
      rafId = null;
      const track = trackRef.current;
      if (!track) return;

      const rect = track.getBoundingClientRect();
      const viewportAnchor = window.innerHeight * 0.62;
      const traveled = viewportAnchor - rect.top;
      const ratio = rect.height > 0 ? Math.min(1, Math.max(0, traveled / rect.height)) : 0;
      setProgress(ratio);
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(compute);
      }
    };

    compute();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const pct = Math.round(progress * 1000) / 10;

  return (
    <section
      id="how-it-works"
      ref={sectionRef}
      className="relative bg-[#0B0D0C] py-16 sm:py-28 lg:py-32 text-luxe-stone border-t border-luxe-border overflow-hidden"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="text-center max-w-2xl mx-auto">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-luxe-surface px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-luxe-lime">
            How It Works
          </span>
          <h2 className="mt-5 text-3xl font-extrabold tracking-[-0.025em] sm:text-5xl leading-[1.06]">
            <RevealLine>From webcam frame to</RevealLine>
            <RevealLine delay={110}>
              <span className="text-luxe-lime">structured report.</span>
            </RevealLine>
          </h2>
        </div>

        {/* Vertical Timeline Track */}
        <div ref={trackRef} className="relative mt-12 sm:mt-20 pb-6 sm:pb-8">
          {/* Static dim track spine */}
          <div
            className="absolute top-0 bottom-0 left-4 sm:left-5 md:left-1/2 md:-translate-x-1/2 w-[2px] bg-white/10"
            aria-hidden="true"
          />

          {/* Scroll-driven glowing Volt Lime progress beam */}
          <div
            className="absolute top-0 left-4 sm:left-5 md:left-1/2 md:-translate-x-1/2 w-[2.5px] bg-gradient-to-b from-luxe-lime/40 via-luxe-lime to-luxe-lime shadow-[0_0_16px_rgba(216,247,64,0.65)] transition-[height] duration-75 ease-out"
            style={{ height: `${pct}%` }}
            aria-hidden="true"
          />

          {/* Glowing Orb riding the leading edge of the beam */}
          <div
            className="pointer-events-none absolute left-4 sm:left-5 md:left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 transition-[top] duration-75 ease-out"
            style={{ top: `${pct}%` }}
            aria-hidden="true"
          >
            <span className="block h-3.5 w-3.5 sm:h-4 sm:w-4 rounded-full bg-luxe-lime shadow-[0_0_0_5px_rgba(216,247,64,0.22),0_0_24px_rgba(216,247,64,0.9)]" />
          </div>

          {/* Alternating Left / Right Steps */}
          <div className="space-y-12 sm:space-y-16 md:space-y-28">
            {steps.map((item, idx) => {
              const isLeft = idx % 2 === 0;
              const threshold = (idx + 0.35) / steps.length;
              const isActive = progress >= threshold;

              return (
                <div
                  key={item.step}
                  className={`relative grid md:grid-cols-2 md:gap-16 items-start transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isActive
                      ? 'opacity-100 translate-y-0'
                      : 'opacity-25 translate-y-8'
                  }`}
                >
                  {/* Step Milestone Dot on Center Rail */}
                  <span
                    className={`absolute left-4 sm:left-5 md:left-1/2 top-2 -translate-x-1/2 z-10 h-3 w-3 rounded-full border-2 transition-all duration-500 ${
                      isActive
                        ? 'border-luxe-lime bg-luxe-lime scale-125 shadow-[0_0_12px_rgba(216,247,64,0.75)]'
                        : 'border-white/25 bg-[#0B0D0C]'
                    }`}
                    aria-hidden="true"
                  />

                  {/* Content Column (alternates side on md+, always right of rail on mobile) */}
                  <div
                    className={`pl-11 sm:pl-14 md:pl-0 ${
                      isLeft
                        ? 'md:col-start-1 md:text-right md:pr-4'
                        : 'md:col-start-2 md:text-left md:pl-4'
                    }`}
                  >
                    <div
                      className={`flex items-baseline gap-4 ${
                        isLeft ? 'md:justify-end' : 'md:justify-start'
                      }`}
                    >
                      {!isLeft && (
                        <span
                          className={`hidden sm:inline font-mono text-5xl sm:text-7xl font-bold leading-none tracking-tight transition-colors duration-500 ${
                            isActive ? 'text-luxe-lime/85' : 'text-white/15'
                          }`}
                        >
                          {item.step}
                        </span>
                      )}
                      <div>
                        <span
                          className={`text-[11px] font-bold uppercase tracking-[0.16em] transition-colors duration-500 ${
                            isActive ? 'text-luxe-lime' : 'text-luxe-muted'
                          }`}
                        >
                          Step {item.step}
                        </span>
                        <h3 className="mt-1 text-xl sm:text-2xl md:text-3xl font-bold tracking-tight text-luxe-stone">
                          {item.title}
                        </h3>
                      </div>
                      {isLeft && (
                        <span
                          className={`hidden md:inline font-mono text-5xl sm:text-7xl font-bold leading-none tracking-tight transition-colors duration-500 ${
                            isActive ? 'text-luxe-lime/85' : 'text-white/15'
                          }`}
                        >
                          {item.step}
                        </span>
                      )}
                    </div>

                    <p
                      className={`mt-3 sm:mt-4 text-sm sm:text-base leading-relaxed text-luxe-muted max-w-md ${
                        isLeft ? 'md:ml-auto' : ''
                      }`}
                    >
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
