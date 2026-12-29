import { Link } from 'react-router-dom';
import { ArrowUpRight, PlayCircle } from 'lucide-react';

/**
 * Clean, responsive editorial Hero:
 * - Mobile (< md): stacked layout so headline, athlete cutout, and CTAs never overlap.
 * - Desktop (md+): full-bleed layered Gymoru-style composition.
 */
export default function Hero() {
  return (
    <section
      id="home"
      className="relative w-full overflow-hidden bg-[#141714] pt-24 pb-10 sm:pt-28 md:min-h-[100svh] md:pt-28 md:pb-10 flex flex-col justify-between"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 68% 68% at 15% 24%, rgba(116, 124, 96, 0.72), transparent 62%), radial-gradient(ellipse 58% 62% at 88% 36%, rgba(110, 114, 110, 0.38), transparent 65%), linear-gradient(180deg, #43473C 0%, #202421 50%, #0E110F 100%)',
      }}
    >
      {/* Desktop Massive KINETIQ Wordmark behind athlete */}
      <div
        className="pointer-events-none hidden md:flex absolute inset-x-0 bottom-[10%] items-end justify-center select-none overflow-hidden"
        aria-hidden="true"
      >
        <span className="font-extrabold uppercase leading-[0.8] tracking-[-0.055em] text-[20vw] lg:text-[18.5vw] text-white/[0.13] whitespace-nowrap">
          KINETIQ
        </span>
      </div>

      {/* Desktop Centered Athlete Cutout */}
      <div
        className="pointer-events-none hidden md:flex absolute inset-x-0 bottom-0 top-16 items-end justify-center"
        aria-hidden="true"
      >
        <picture className="flex h-full items-end justify-center">
          <source srcSet="/hero-athlete.webp" type="image/webp" />
          <img
            src="/hero-athlete.png"
            alt="KinetiQ Pro athlete holding a matte hex dumbbell"
            className="h-[92%] lg:h-[96%] w-auto max-w-none object-contain object-bottom select-none"
          />
        </picture>
      </div>

      {/* Foreground Asymmetric Editorial Copy Grid */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 flex-1 flex flex-col justify-between gap-6 md:gap-12">
        {/* Top Row: Left Display Headline + Right Honest Product Tag */}
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between pt-2 md:pt-8">
          <div className="max-w-lg animate-fade-up">
            <h1 className="text-[2.6rem] sm:text-5xl lg:text-[4.6rem] font-semibold tracking-[-0.03em] leading-[1.0] text-luxe-stone">
              Fitness
              <br />
              Starts With <span className="text-luxe-lime">Form.</span>
            </h1>
          </div>

          <div className="md:text-right animate-fade-up">
            <div className="inline-flex items-center gap-3 rounded-full border border-white/15 bg-luxe-dark/65 px-3.5 py-2 backdrop-blur-md">
              <div className="flex -space-x-1.5" aria-hidden="true">
                <span className="h-4 w-4 sm:h-5 sm:w-5 rounded-full border-2 border-luxe-dark bg-luxe-lime" />
                <span className="h-4 w-4 sm:h-5 sm:w-5 rounded-full border-2 border-luxe-dark bg-luxe-stone/85" />
                <span className="h-4 w-4 sm:h-5 sm:w-5 rounded-full border-2 border-luxe-dark bg-luxe-olive" />
              </div>
              <div className="text-left">
                <p className="font-mono text-[11px] font-bold text-luxe-stone leading-none">
                  4 Core Lifts
                </p>
                <p className="mt-0.5 text-[10px] text-luxe-muted leading-none">
                  Squat · Push-up · Deadlift · Curl
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Athlete Showcase — cleanly stacked with zero text overlap */}
        <div className="relative md:hidden flex items-end justify-center pt-2 overflow-hidden">
          <span
            className="pointer-events-none absolute inset-x-0 bottom-2 text-center font-extrabold uppercase leading-[0.8] tracking-[-0.055em] text-[24vw] text-white/[0.12] select-none whitespace-nowrap"
            aria-hidden="true"
          >
            KINETIQ
          </span>
          <picture className="relative flex justify-center">
            <source srcSet="/hero-athlete.webp" type="image/webp" />
            <img
              src="/hero-athlete.png"
              alt="KinetiQ Pro athlete holding a matte hex dumbbell"
              className="h-[310px] sm:h-[380px] w-auto object-contain object-bottom select-none"
            />
          </picture>
        </div>

        {/* Bottom Row: Left Product Proof + Right Description & Lime CTA */}
        <div className="grid gap-6 md:grid-cols-12 md:items-end pb-2 md:pb-6">
          <div className="md:col-span-5 space-y-4 md:space-y-5">
            <div className="inline-flex items-center gap-4 rounded-2xl border border-white/15 bg-luxe-dark/65 px-4 py-3 backdrop-blur-md">
              <span className="font-mono text-2xl sm:text-4xl font-bold tracking-tight text-luxe-stone">
                33
              </span>
              <div className="text-xs leading-snug text-luxe-muted">
                <p className="font-semibold text-luxe-stone">Body Landmarks</p>
                <p>Tracked live inside your browser</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.12em] sm:tracking-[0.14em] text-luxe-stone/90">
              <span>On-Device CV</span>
              <span className="h-1.5 w-1.5 rounded-full bg-luxe-lime" />
              <span>Voice Coaching</span>
              <span className="h-1.5 w-1.5 rounded-full bg-luxe-lime" />
              <span>Velocity Analytics</span>
            </div>
          </div>

          <div className="md:col-span-5 md:col-start-8 space-y-4 md:space-y-5">
            <p className="max-w-sm text-sm leading-relaxed text-luxe-stone/90 sm:text-[15px]">
              Track every rep, joint angle, posture alert, and velocity trend through your
              webcam — with real-time English &amp; Hinglish voice coaching and zero extra hardware.
            </p>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <Link
                to="/app"
                className="group inline-flex items-center justify-between sm:justify-start gap-3 rounded-full bg-luxe-lime pl-6 pr-2 py-2 text-sm font-bold text-luxe-ink shadow-[0_14px_34px_-10px_rgba(216,247,64,0.45)] transition-all duration-200 hover:bg-luxe-limeHover hover:-translate-y-0.5"
              >
                <span>Get Started</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-luxe-ink text-luxe-lime transition-transform group-hover:rotate-12">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </Link>
              <a
                href="#features"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-white/20 bg-luxe-dark/65 px-5 py-3 text-sm font-semibold text-luxe-stone backdrop-blur-md transition-colors hover:border-luxe-lime/50 hover:text-luxe-lime"
              >
                <PlayCircle className="h-4 w-4 text-luxe-lime" />
                Explore Features
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Smooth bottom vignette grounding the figure */}
      <div
        className="pointer-events-none hidden md:block absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-luxe-dark via-luxe-dark/55 to-transparent"
        aria-hidden="true"
      />
    </section>
  );
}
