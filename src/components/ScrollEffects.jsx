import { useEffect, useRef, useState } from 'react';

/**
 * Shared IntersectionObserver hook that reveals elements once as they enter
 * from the bottom of the viewport. Respects prefers-reduced-motion.
 */
function useInViewOnce(options = {}) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (
      typeof window === 'undefined' ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
      typeof IntersectionObserver === 'undefined'
    ) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: options.threshold ?? 0.12,
        rootMargin: options.rootMargin ?? '0px 0px -48px 0px',
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [options.threshold, options.rootMargin]);

  return [ref, visible];
}

/**
 * Razor-thin Volt Lime scroll progress indicator fixed along the top edge.
 */
export function ScrollProgressBar() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let rafId = null;
    const update = () => {
      rafId = null;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const next = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      setProgress(next);
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px] bg-transparent"
      aria-hidden="true"
    >
      <div
        className="h-full origin-left bg-luxe-lime transition-transform duration-75 ease-out shadow-[0_0_10px_rgba(216,247,64,0.6)]"
        style={{ transform: `scaleX(${progress})` }}
      />
    </div>
  );
}

/**
 * Smooth bottom-up entrance animation triggered on scroll.
 */
export function Reveal({
  children,
  delay = 0,
  duration = 700,
  distance = 34,
  className = '',
  as: Tag = 'div',
}) {
  const [ref, visible] = useInViewOnce();

  return (
    <Tag
      ref={ref}
      className={`min-w-0 max-w-full ${className}`}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translate3d(0, 0, 0)' : `translate3d(0, ${distance}px, 0)`,
        transition: `opacity ${duration}ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms, transform ${duration}ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms`,
        willChange: visible ? 'auto' : 'opacity, transform',
      }}
    >
      {children}
    </Tag>
  );
}

/**
 * Masked editorial word/line reveal — text glides upward out of a clean
 * clipped baseline as you scroll to it.
 */
export function RevealLine({
  children,
  delay = 0,
  duration = 760,
  className = '',
}) {
  const [ref, visible] = useInViewOnce({ threshold: 0.15, rootMargin: '0px 0px -28px 0px' });

  return (
    <span ref={ref} className={`block overflow-hidden pb-[0.08em] ${className}`}>
      <span
        className="block"
        style={{
          transform: visible ? 'translate3d(0, 0%, 0)' : 'translate3d(0, 108%, 0)',
          opacity: visible ? 1 : 0,
          transition: `transform ${duration}ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms, opacity ${duration * 0.8}ms ease ${delay}ms`,
          willChange: visible ? 'auto' : 'transform, opacity',
        }}
      >
        {children}
      </span>
    </span>
  );
}
