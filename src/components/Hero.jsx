import { Link } from 'react-router-dom';
import { ArrowRight, PlayCircle, Sparkles, CheckCircle2 } from 'lucide-react';
import HeroVisual from './HeroVisual';

export default function Hero() {
  return (
    <section
      id="home"
      className="relative overflow-hidden bg-kinetic-bg bg-hero-radial pt-12 pb-20 sm:pt-16 sm:pb-24 lg:pt-20 lg:pb-28"
    >
      {/* Subtle geometric background grid */}
      <div
        className="pointer-events-none absolute inset-0 bg-subtle-grid bg-[size:48px_48px] opacity-60 [mask-image:radial-gradient(ellipse_at_center,black_40%,transparent_80%)]"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-14 lg:grid-cols-12 lg:gap-10">
          {/* Copy Column */}
          <div className="lg:col-span-6 animate-fade-up">
            <span className="surface-badge">
              <Sparkles className="h-3.5 w-3.5 text-kinetic-accent" />
              AI-Powered Personal Fitness Intelligence Platform
            </span>

            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-kinetic-text sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]">
              Train Smarter.{' '}
              <span className="text-kinetic-accent">Move Better.</span>{' '}
              Perform Stronger.
            </h1>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-kinetic-muted sm:text-lg">
              Your intelligent fitness companion for real-time movement tracking, posture insights
              and personalized workout analytics.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link to="/app" className="btn-primary px-7 py-3.5 text-sm shadow-glow">
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a href="#features" className="btn-secondary-dark px-7 py-3.5 text-sm">
                <PlayCircle className="h-4 w-4 text-kinetic-accent" />
                Explore Features
              </a>
            </div>

            {/* Honest capability highlights */}
            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs font-medium text-kinetic-muted">
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-kinetic-accent" />
                Webcam-based computer vision
              </span>
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-kinetic-accent" />
                Voice & audio cueing
              </span>
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-kinetic-accent" />
                Structured session reports
              </span>
            </div>
          </div>

          {/* Visual Column */}
          <div className="lg:col-span-6 lg:pl-6">
            <HeroVisual />
          </div>
        </div>
      </div>
    </section>
  );
}
