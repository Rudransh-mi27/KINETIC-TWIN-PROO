import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bot,
  Camera,
  CheckCircle2,
  ChevronDown,
  Clock,
  Cpu,
  Gauge,
  MessageSquare,
  ShieldAlert,
  ShieldCheck,
  Volume2,
  AlertTriangle,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import Logo from '../components/Logo';
import HowItWorksTimeline from '../components/HowItWorksTimeline';
import { Reveal, RevealLine, ScrollProgressBar } from '../components/ScrollEffects';
import { EXERCISES } from '../utils/exercises';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Pick a Movement',
    description:
      'Choose Squat, Push-up, Deadlift, or Bicep Curl. Built-in camera framing tips guide your setup.',
  },
  {
    step: '02',
    title: 'Start Live Camera',
    description:
      'MediaPipe tracks 33 body landmarks locally in your browser with real-time skeleton and angle overlays.',
  },
  {
    step: '03',
    title: 'Train with Voice Cues',
    description:
      'Monitor depth, torso lean, phase tempo, and fatigue drop with English & Hinglish audio feedback.',
  },
  {
    step: '04',
    title: 'Save & Review Reports',
    description:
      'Submit structured rep telemetry and review calculated velocity trends, history, and AI coach insights.',
  },
];

// Clearly identified SAMPLE / DEMO content — zero invented real customers
const SAMPLE_REVIEWS = [
  {
    label: 'Sample UI Testimonial',
    quote:
      '"Placeholder preview quote illustrating how an athlete might reflect on seeing real-time knee angle cues during solo training."',
    author: 'Demo Persona A',
    role: 'Illustrative Sample Entry',
  },
  {
    label: 'Sample UI Testimonial',
    quote:
      '"Placeholder preview quote demonstrating how velocity-drop charts help visualize session pacing across multiple sets."',
    author: 'Demo Persona B',
    role: 'Illustrative Sample Entry',
  },
  {
    label: 'Sample UI Testimonial',
    quote:
      '"Placeholder preview quote showing how structured post-session reports organize alerts without cluttering the live view."',
    author: 'Demo Persona C',
    role: 'Illustrative Sample Entry',
  },
];

const FAQS = [
  {
    q: 'Does KinetiQ Pro upload or store my webcam video?',
    a: 'No. Pose detection runs directly inside your browser via MediaPipe PoseLandmarker. Only structured numeric repetition metrics (angles, durations, velocity, alerts) are sent when you explicitly save a session.',
  },
  {
    q: 'Are posture alerts and risk scores medically validated?',
    a: 'No. All angles, knee-tracking ratios, velocity estimates, and risk scores (low, moderate, high) are application-level heuristics based on 2D webcam landmarks. They are informational training feedback and not medical diagnoses or injury assessments.',
  },
  {
    q: 'Which exercises are supported?',
    a: 'KinetiQ Pro currently supports squat, push-up, deadlift, and bicep curl.',
  },
  {
    q: 'Is the Kinetic AI Coach live?',
    a: 'Yes! Kinetic AI Coach is live in both English and Hinglish, and can review exercise technique, movement velocity, fatigue trends, and your saved workout history.',
  },
  {
    q: 'Do I need to create an account or log in?',
    a: 'No. Your workout history is automatically isolated to your device using a private anonymous device identifier stored locally in your browser.',
  },
];

export default function LandingPage() {
  const [openFaq, setOpenFaq] = useState(0);

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-luxe-dark text-luxe-stone">
      <ScrollProgressBar />
      <Navbar />
      <Hero />

      {/* 1. Why KinetiQ Pro — ASYMMETRIC BENTO LAYOUT (60% Warm Stone #F3F4EF) */}
      <section id="product" className="bg-luxe-stone py-16 sm:py-24 lg:py-28 text-luxe-ink">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <Reveal>
                <span className="inline-flex items-center gap-2 rounded-full border border-luxe-ink/12 bg-white px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-luxe-ink">
                  <span className="h-2 w-2 rounded-full bg-luxe-lime ring-2 ring-luxe-ink/15" />
                  Why KinetiQ Pro
                </span>
              </Reveal>
              <h2 className="mt-5 text-3xl font-extrabold tracking-[-0.025em] sm:text-5xl leading-[1.05]">
                <RevealLine>Precision movement intelligence,</RevealLine>
                <RevealLine delay={100}>without clinic-grade complexity.</RevealLine>
              </h2>
            </div>
            <Reveal delay={140}>
              <p className="max-w-sm text-sm leading-relaxed text-luxe-inkMuted">
                Built for focused solo training — combining browser-native computer vision with
                structured workout analytics in a calm, distraction-free interface.
              </p>
            </Reveal>
          </div>

          {/* Asymmetric Bento Mosaic */}
          <div className="mt-14 grid gap-5 lg:grid-cols-12">
            {/* Tall Dark Feature Anchor (Left) */}
            <Reveal className="lg:col-span-6 flex" delay={60}>
              <div className="flex w-full flex-col justify-between rounded-[2rem] bg-luxe-dark p-7 sm:p-9 text-luxe-stone shadow-[0_24px_50px_-24px_rgba(14,17,15,0.45)]">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-luxe-lime text-luxe-ink">
                    <Cpu className="h-6 w-6" />
                  </div>
                  <span className="font-mono text-xs font-semibold text-luxe-lime tracking-widest">
                    01 / PRIVACY
                  </span>
                </div>

                <div className="mt-10 sm:mt-14">
                  <h3 className="text-2xl sm:text-3xl font-bold tracking-tight">
                    On-Device Computer Vision
                  </h3>
                  <p className="mt-3 max-w-md text-sm leading-relaxed text-luxe-muted">
                    MediaPipe Pose tracks 33 body landmarks directly inside your browser so your
                    raw webcam video stays completely private on your device while joint angles
                    update in real time.
                  </p>

                  <div className="mt-7 flex flex-wrap gap-2">
                    {['33 Landmarks', 'Local Processing', 'No Video Upload'].map((pill) => (
                      <span
                        key={pill}
                        className="rounded-full border border-white/15 bg-luxe-surface px-3.5 py-1.5 font-mono text-[11px] font-medium text-luxe-stone"
                      >
                        {pill}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </Reveal>

            {/* Right Asymmetric Stack */}
            <div className="lg:col-span-6 flex flex-col gap-5">
              <Reveal delay={140}>
                <div className="flex flex-col sm:flex-row sm:items-center gap-6 rounded-[2rem] border border-luxe-ink/8 bg-luxe-stoneAlt p-7 sm:p-8">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-luxe-ink text-luxe-lime">
                    <Camera className="h-6 w-6" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xl font-bold tracking-tight">Zero Extra Hardware</h3>
                      <span className="font-mono text-xs font-semibold text-luxe-inkMuted">02</span>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-luxe-inkMuted">
                      Runs in your browser using any standard laptop or desktop webcam — no
                      wearables, smart mirrors, or depth sensors required.
                    </p>
                  </div>
                </div>
              </Reveal>

              <div className="grid flex-1 gap-5 sm:grid-cols-12">
                <Reveal className="sm:col-span-7 flex" delay={200}>
                  <div className="flex w-full flex-col justify-between rounded-[2rem] border border-luxe-ink/10 bg-white p-7">
                    <div className="flex items-center justify-between">
                      <Gauge className="h-6 w-6 text-luxe-ink" />
                      <span className="font-mono text-xs font-semibold text-luxe-inkMuted">03</span>
                    </div>
                    <div className="mt-8">
                      <h3 className="text-lg font-bold tracking-tight">
                        Velocity &amp; Tempo Awareness
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-luxe-inkMuted">
                        Monitor eccentric and concentric movement phases alongside estimated rep
                        velocity to spot fatigue trends objectively.
                      </p>
                    </div>
                    <div className="mt-5 flex items-end gap-1.5 h-8" aria-hidden="true">
                      {[92, 86, 80, 72, 64, 54].map((h, idx) => (
                        <span
                          key={idx}
                          style={{ height: `${h}%` }}
                          className={`flex-1 rounded-full ${
                            idx < 4 ? 'bg-luxe-ink' : 'bg-luxe-lime'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </Reveal>

                <Reveal className="sm:col-span-5 flex" delay={260}>
                  <div className="flex w-full flex-col justify-between rounded-[2rem] bg-luxe-lime p-7 text-luxe-ink">
                    <div className="flex items-center justify-between">
                      <ShieldCheck className="h-6 w-6 text-luxe-ink" />
                      <span className="font-mono text-xs font-bold text-luxe-ink/70">04</span>
                    </div>
                    <div className="mt-8">
                      <h3 className="text-lg font-bold tracking-tight leading-snug">
                        Honest, Transparent Metrics
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-luxe-ink/80">
                        No invented benchmarks or medical claims. Risk scores and alerts are
                        clearly framed as coaching estimates.
                      </p>
                    </div>
                  </div>
                </Reveal>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Smart AI Features — DYNAMIC BENTO MOSAIC (Obsidian #0E110F) */}
      <section id="features" className="bg-luxe-dark py-16 sm:py-24 lg:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <Reveal>
                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-luxe-surface px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-luxe-stone">
                  Smart AI Features
                </span>
              </Reveal>
              <h2 className="mt-5 text-3xl font-extrabold tracking-[-0.025em] sm:text-5xl leading-[1.06]">
                <RevealLine>Every core system engineered</RevealLine>
                <RevealLine delay={100}>for real-time coaching.</RevealLine>
              </h2>
            </div>
            <Reveal delay={140}>
              <Link
                to="/app"
                className="group self-start md:self-auto inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-luxe-surface pl-5 pr-1.5 py-1.5 text-xs font-bold text-luxe-stone transition-colors hover:border-luxe-lime/50"
              >
                <span>Launch Dashboard</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-luxe-lime text-luxe-ink">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </Link>
            </Reveal>
          </div>

          <div className="mt-14 space-y-5">
            {/* Row 1: 7 / 5 */}
            <div className="grid gap-5 lg:grid-cols-12">
              <Reveal className="lg:col-span-7 flex" delay={60}>
                <div className="flex w-full flex-col justify-between rounded-[2rem] border border-luxe-border bg-luxe-surface p-7 sm:p-9 overflow-hidden relative">
                  <div className="max-w-md relative z-10">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-luxe-lime/15 text-luxe-lime border border-luxe-lime/30">
                      <Activity className="h-5 w-5" />
                    </div>
                    <h3 className="mt-6 text-2xl font-bold text-luxe-stone">
                      33-Landmark Skeleton Overlay
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-luxe-muted">
                      Crisp HTML5 Canvas overlay renders tracked limbs, torso alignment, and
                      primary joint angles computed with{' '}
                      <code className="font-mono text-luxe-lime">Math.atan2</code>.
                    </p>
                  </div>
                  <div className="mt-8 flex flex-wrap gap-2 font-mono text-[11px] text-luxe-muted">
                    <span className="rounded-full border border-white/10 bg-luxe-surfaceAlt px-3 py-1">
                      Knee °
                    </span>
                    <span className="rounded-full border border-white/10 bg-luxe-surfaceAlt px-3 py-1">
                      Elbow °
                    </span>
                    <span className="rounded-full border border-white/10 bg-luxe-surfaceAlt px-3 py-1">
                      Hip Hinge °
                    </span>
                    <span className="rounded-full border border-luxe-lime/30 bg-luxe-lime/10 px-3 py-1 text-luxe-lime">
                      ~30 FPS
                    </span>
                  </div>
                </div>
              </Reveal>

              <Reveal className="lg:col-span-5 flex" delay={140}>
                <div className="flex w-full flex-col justify-between rounded-[2rem] border border-luxe-border bg-luxe-surfaceAlt p-7 sm:p-9">
                  <div>
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-luxe-stone text-luxe-ink">
                      <Clock className="h-5 w-5" />
                    </div>
                    <h3 className="mt-6 text-xl font-bold text-luxe-stone">
                      Automatic Rep &amp; Phase Counting
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-luxe-muted">
                      State-machine tracking separates eccentric (lowering) and concentric (lifting)
                      phases for structured rep records.
                    </p>
                  </div>
                  <div className="mt-6 sm:mt-8 flex flex-wrap sm:flex-nowrap items-center gap-1.5 text-[10px] sm:text-[11px] font-mono">
                    {['Ready', 'Down', 'Bottom', 'Up'].map((stage, i) => (
                      <span
                        key={stage}
                        className={`flex-1 min-w-[60px] rounded-full py-1.5 px-2 text-center font-semibold ${
                          i === 2
                            ? 'bg-luxe-lime text-luxe-ink'
                            : 'border border-white/10 bg-luxe-dark text-luxe-muted'
                        }`}
                      >
                        {stage}
                      </span>
                    ))}
                  </div>
                </div>
              </Reveal>
            </div>

            {/* Row 2: 4 / 8 */}
            <div className="grid gap-5 lg:grid-cols-12">
              <Reveal className="lg:col-span-4 flex" delay={60}>
                <div className="flex w-full flex-col justify-between rounded-[2rem] bg-luxe-stone p-7 text-luxe-ink">
                  <div>
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-luxe-ink text-luxe-lime">
                      <Volume2 className="h-5 w-5" />
                    </div>
                    <h3 className="mt-6 text-xl font-bold">Voice &amp; Buzzer Feedback</h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-luxe-inkMuted">
                      Instant Web Speech cues and Web Audio tone alerts with configurable 3–5s
                      cooldown to avoid spam.
                    </p>
                  </div>
                  <div className="mt-6 inline-flex self-start rounded-full bg-luxe-stoneAlt p-1 text-[11px] font-bold">
                    <span className="rounded-full bg-luxe-ink px-3 py-1 text-luxe-lime">
                      English
                    </span>
                    <span className="px-3 py-1 text-luxe-inkMuted">Hinglish</span>
                  </div>
                </div>
              </Reveal>

              <Reveal className="lg:col-span-8 flex" delay={140}>
                <div className="flex w-full flex-col justify-between sm:flex-row sm:items-end gap-6 rounded-[2rem] border border-luxe-border bg-luxe-surface p-7 sm:p-9">
                  <div className="max-w-md">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-luxe-lime/15 text-luxe-lime border border-luxe-lime/30">
                      <BarChart3 className="h-5 w-5" />
                    </div>
                    <h3 className="mt-6 text-2xl font-bold text-luxe-stone">
                      Session Velocity Analytics
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-luxe-muted">
                      Automatic average velocity, velocity drop percentage, risk classification, and
                      concise post-workout summaries.
                    </p>
                  </div>
                  <div className="flex items-end gap-2 h-24 w-full sm:w-48 shrink-0" aria-hidden="true">
                    {[88, 82, 76, 70, 62, 54, 46].map((h, i) => (
                      <div key={i} className="flex-1 flex flex-col items-center gap-1.5">
                        <span
                          style={{ height: `${h}%` }}
                          className={`w-full rounded-t-md ${
                            i >= 5 ? 'bg-luxe-lime' : 'bg-white/20'
                          }`}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </Reveal>
            </div>

            {/* Row 3: 6 / 6 */}
            <div className="grid gap-5 lg:grid-cols-12">
              <Reveal className="lg:col-span-6 flex" delay={60}>
                <div className="flex w-full flex-col justify-between rounded-[2rem] bg-luxe-lime p-7 sm:p-9 text-luxe-ink">
                  <div>
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-luxe-ink text-luxe-lime">
                      <Bot className="h-5 w-5" />
                    </div>
                    <h3 className="mt-6 text-2xl font-bold">Kinetic AI Coach Workspace</h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-luxe-ink/80">
                      Chat in English or Hinglish about technique, velocity, fatigue trends, and
                      insights from your own saved sessions.
                    </p>
                  </div>
                  <Link
                    to="/app/chat"
                    className="mt-7 inline-flex self-start items-center gap-2 rounded-full bg-luxe-ink px-5 py-2.5 text-xs font-bold text-luxe-stone transition-transform hover:-translate-y-0.5"
                  >
                    Open AI Coach
                    <ArrowUpRight className="h-4 w-4 text-luxe-lime" />
                  </Link>
                </div>
              </Reveal>

              <Reveal className="lg:col-span-6 flex" delay={140}>
                <div className="flex w-full flex-col justify-between rounded-[2rem] border border-luxe-border bg-luxe-surfaceAlt p-7 sm:p-9">
                  <div>
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-luxe-stone">
                      <ShieldAlert className="h-5 w-5" />
                    </div>
                    <h3 className="mt-6 text-2xl font-bold text-luxe-stone">
                      Posture Condition Alerts
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-luxe-muted">
                      Flags estimated back tilt, inward knee tracking, and fatigue drop conditions
                      per repetition for clear post-session review.
                    </p>
                  </div>
                  <div className="mt-7 flex flex-wrap gap-2">
                    {['Back Tilt', 'Knee Valgus', 'Fatigue Drop'].map((flag) => (
                      <span
                        key={flag}
                        className="rounded-full border border-white/15 bg-luxe-dark px-3.5 py-1.5 text-xs font-semibold text-luxe-stone"
                      >
                        {flag}
                      </span>
                    ))}
                  </div>
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* 3. How It Works — SCROLL-DRIVEN GLOWING VERTICAL TIMELINE */}
      <HowItWorksTimeline steps={HOW_IT_WORKS} />

      {/* 4. Supported Exercises — LOOKBOOK HAIRLINE STRIPS (Warm Stone #F3F4EF) */}
      <section className="bg-luxe-stone py-16 sm:py-24 lg:py-28 text-luxe-ink">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <Reveal>
                <span className="inline-flex items-center gap-2 rounded-full border border-luxe-ink/12 bg-white px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-luxe-ink">
                  Supported Exercises
                </span>
              </Reveal>
              <h2 className="mt-5 text-3xl font-extrabold tracking-[-0.025em] sm:text-5xl">
                <RevealLine>Track your core</RevealLine>
                <RevealLine delay={100}>strength movements.</RevealLine>
              </h2>
            </div>
            <Reveal delay={140}>
              <p className="max-w-sm text-sm leading-relaxed text-luxe-inkMuted">
                Every supported lift monitors joint depth, tempo, posture alignment, and velocity
                trends live.
              </p>
            </Reveal>
          </div>

          <div className="mt-14 divide-y divide-luxe-ink/12 border-y border-luxe-ink/12">
            {EXERCISES.map((ex, idx) => (
              <Reveal key={ex.id} delay={idx * 70}>
                <Link
                  to="/app/workout"
                  className="group grid gap-4 py-6 sm:py-8 md:grid-cols-12 md:items-center transition-colors hover:bg-luxe-stoneAlt/60 px-2 sm:px-3 sm:-mx-3 rounded-2xl"
                >
                  <div className="md:col-span-1 font-mono text-sm font-bold text-luxe-inkMuted">
                    0{idx + 1}
                  </div>
                  <div className="md:col-span-3">
                    <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-luxe-ink">
                      {ex.label}
                    </h3>
                    <p className="mt-1 text-xs font-medium text-luxe-inkMuted">
                      {ex.primaryJoint}
                    </p>
                  </div>
                  <div className="md:col-span-5 text-sm leading-relaxed text-luxe-inkMuted">
                    {ex.description}
                  </div>
                  <div className="md:col-span-3 flex items-center md:justify-end gap-3">
                    <span className="rounded-full border border-luxe-ink/12 bg-white px-3 py-1 text-[11px] font-semibold text-luxe-ink">
                      {ex.backendSupported ? ex.category : 'Coming Soon'}
                    </span>
                    <span className="flex h-10 w-10 items-center justify-center rounded-full border border-luxe-ink/15 text-luxe-ink transition-all group-hover:border-luxe-ink group-hover:bg-luxe-lime">
                      <ArrowUpRight className="h-4 w-4" />
                    </span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Live Workout Tracking Preview (Obsidian #0E110F) */}
      <section className="overflow-x-clip bg-luxe-dark py-16 sm:py-24 lg:py-28 text-luxe-stone">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:gap-12 lg:grid-cols-12">
            <Reveal className="min-w-0 lg:col-span-5" delay={60}>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-luxe-surface px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-luxe-stone">
                Interface Preview
              </span>
              <h2 className="mt-5 text-3xl font-extrabold tracking-[-0.025em] sm:text-4xl">
                <RevealLine>Live Workout</RevealLine>
                <RevealLine delay={100}>Tracking Studio</RevealLine>
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-luxe-muted">
                Start your camera, pick a movement, and watch live skeleton landmarks, joint-angle
                callouts, phase transitions, estimated velocity, and posture alerts side-by-side
                without clutter.
              </p>
              <ul className="mt-6 space-y-3 text-sm text-luxe-stone">
                {[
                  'Mirror-corrected HTML5 canvas skeleton overlay',
                  'Real Math.atan2 joint-angle & back-tilt tracking',
                  'Eccentric / concentric phase breakdown per rep',
                  'Save completed sessions directly to your history',
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2.5 min-w-0">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-luxe-lime" />
                    <span className="min-w-0">{line}</span>
                  </li>
                ))}
              </ul>
              <Link
                to="/app/workout"
                className="mt-8 inline-flex items-center gap-2.5 rounded-full bg-luxe-lime pl-6 pr-2 py-2 text-sm font-bold text-luxe-ink transition-transform hover:-translate-y-0.5"
              >
                <span>Open Live Workout</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-luxe-ink text-luxe-lime">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </Link>
            </Reveal>

            <Reveal className="min-w-0 w-full lg:col-span-7" delay={140}>
              <div className="w-full min-w-0 overflow-hidden rounded-[2rem] border border-luxe-border bg-luxe-surface p-4 sm:p-6 shadow-glass text-luxe-stone">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-luxe-lime animate-pulse" />
                    <span className="font-semibold truncate">Live Studio · Preview</span>
                  </div>
                  <span className="font-mono text-[11px] text-luxe-muted">/app/workout</span>
                </div>
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-12">
                  <div className="min-w-0 w-full sm:col-span-8 flex min-h-[180px] sm:aspect-video flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-luxe-dark text-center px-4 py-6 sm:px-6">
                    <Camera className="h-8 w-8 shrink-0 text-luxe-lime" />
                    <p className="mt-3 text-sm font-semibold">Camera feed starts on demand</p>
                    <p className="mt-1 max-w-xs text-xs leading-relaxed text-luxe-muted">
                      33 landmarks &amp; angle callouts render here locally once permission is
                      granted.
                    </p>
                  </div>
                  <div className="min-w-0 w-full sm:col-span-4 grid grid-cols-2 sm:grid-cols-1 gap-2.5 text-xs">
                    {[
                      { k: 'Exercise', v: 'Squat' },
                      { k: 'Primary Joint', v: 'Knee °' },
                      { k: 'Tilt Alert', v: 'Active' },
                      { k: 'Voice Cues', v: 'EN / Hinglish' },
                    ].map((row) => (
                      <div
                        key={row.k}
                        className="min-w-0 rounded-xl border border-white/10 bg-luxe-dark p-3"
                      >
                        <p className="text-[10px] uppercase tracking-wider text-luxe-muted truncate">
                          {row.k}
                        </p>
                        <p className="mt-1 font-mono text-xs sm:text-sm font-semibold text-luxe-lime break-words">
                          {row.v}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 6. Performance Analytics Preview (Warm Stone #F3F4EF) */}
      <section className="bg-luxe-stone py-16 sm:py-24 lg:py-28 text-luxe-ink">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <Reveal className="order-2 lg:order-1 lg:col-span-7" delay={140}>
              <div className="rounded-[2rem] border border-luxe-ink/10 bg-luxe-dark p-6 sm:p-7 text-luxe-stone shadow-[0_24px_60px_-24px_rgba(14,17,15,0.4)]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
                  <div>
                    <p className="text-sm font-bold text-luxe-stone">
                      Velocity &amp; Fatigue Architecture
                    </p>
                    <p className="text-xs text-luxe-muted">
                      Built automatically from your saved workout sessions
                    </p>
                  </div>
                  <span className="rounded-full border border-luxe-lime/35 bg-luxe-lime/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-luxe-lime">
                    Conceptual Preview
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { k: 'Avg Velocity', v: 'Per Set' },
                    { k: 'Velocity Drop', v: 'Auto %' },
                    { k: 'Risk Level', v: 'Low / Mod / High' },
                    { k: 'Fatigue Rep', v: 'Auto Flagged' },
                  ].map((item) => (
                    <div
                      key={item.k}
                      className="rounded-xl border border-white/10 bg-luxe-surface p-3"
                    >
                      <p className="text-[10px] uppercase tracking-wider text-luxe-muted">
                        {item.k}
                      </p>
                      <p className="mt-1.5 font-mono text-xs font-semibold text-luxe-lime">
                        {item.v}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-5 rounded-2xl border border-white/10 bg-luxe-surface p-5">
                  <div className="flex items-end justify-between gap-1.5 sm:gap-2 h-24 sm:h-32 px-0 sm:px-2" aria-hidden="true">
                    {[84, 78, 74, 68, 62, 54, 46, 38].map((h, i) => (
                      <div key={i} className="flex-1 flex flex-col items-center gap-2">
                        <div
                          className={`w-full rounded-t-lg ${
                            i >= 6
                              ? 'bg-luxe-lime'
                              : 'bg-gradient-to-t from-luxe-surfaceAlt to-luxe-stone/70'
                          }`}
                          style={{ height: `${h}%` }}
                        />
                        <span className="font-mono text-[9px] text-luxe-muted">R{i + 1}</span>
                      </div>
                    ))}
                  </div>
                  <p className="mt-3 text-center text-[11px] text-luxe-muted">
                    Illustrative bar shape only — actual charts render exclusively from saved
                    sessions.
                  </p>
                </div>
              </div>
            </Reveal>

            <Reveal className="order-1 lg:order-2 lg:col-span-5" delay={60}>
              <span className="inline-flex items-center gap-2 rounded-full border border-luxe-ink/12 bg-white px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-luxe-ink">
                Performance Analytics
              </span>
              <h2 className="mt-5 text-3xl font-extrabold tracking-[-0.025em] sm:text-4xl">
                <RevealLine>Turn raw repetitions</RevealLine>
                <RevealLine delay={100}>into readable trends.</RevealLine>
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-luxe-inkMuted">
                Every saved session receives computed average velocity, velocity drop percentage,
                risk classification, and a concise insight summary so you can review pacing across
                workouts.
              </p>
              <Link
                to="/app/analytics"
                className="mt-8 inline-flex items-center gap-2.5 rounded-full bg-luxe-ink pl-6 pr-2 py-2 text-sm font-bold text-luxe-stone transition-all hover:-translate-y-0.5"
              >
                <span>Explore Analytics</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-luxe-lime text-luxe-ink">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </Link>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 7. Kinetic AI Coach Preview (Obsidian #0E110F) */}
      <section className="bg-luxe-dark py-16 sm:py-24 lg:py-28 text-luxe-stone">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <Reveal className="lg:col-span-5" delay={60}>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-luxe-surface px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-luxe-stone">
                AI Fitness Assistant
              </span>
              <h2 className="mt-5 text-3xl font-extrabold tracking-[-0.025em] sm:text-4xl">
                <RevealLine>Meet Kinetic AI Coach</RevealLine>
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-luxe-muted">
                A dedicated full-screen coaching chat workspace with suggested technique prompts,
                message history, and timestamps — designed to help you review form and pacing at a
                glance.
              </p>
              <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-luxe-lime/25 bg-luxe-surface p-3.5 text-xs text-luxe-stone">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-luxe-lime" />
                <span>
                  Live in English &amp; Hinglish — ask about form cues, movement velocity, fatigue
                  trends, or your saved workouts.
                </span>
              </div>
              <Link
                to="/app/chat"
                className="mt-7 inline-flex items-center gap-2.5 rounded-full bg-luxe-lime pl-6 pr-2 py-2 text-sm font-bold text-luxe-ink transition-transform hover:-translate-y-0.5"
              >
                <MessageSquare className="h-4 w-4" />
                <span>Open Kinetic AI Coach</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-luxe-ink text-luxe-lime">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </Link>
            </Reveal>

            <Reveal className="lg:col-span-7" delay={140}>
              <div className="rounded-[2rem] border border-luxe-border bg-luxe-surface p-6 sm:p-7">
                <div className="flex items-center gap-3 border-b border-white/10 pb-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-luxe-lime text-luxe-ink">
                    <Bot className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-luxe-stone">Kinetic AI Coach</p>
                    <p className="flex items-center gap-1.5 text-xs font-medium text-luxe-muted">
                      <span className="h-2 w-2 rounded-full bg-emerald-400" />
                      Online · English &amp; Hinglish
                    </p>
                  </div>
                </div>
                <div className="mt-5 space-y-3 text-xs sm:text-sm">
                  <div className="ml-auto max-w-[78%] rounded-2xl rounded-tr-sm bg-luxe-lime px-4 py-3 font-medium text-luxe-ink">
                    What does movement velocity mean?
                  </div>
                  <div className="mr-auto max-w-[85%] rounded-2xl rounded-tl-sm border border-white/10 bg-luxe-dark px-4 py-3.5 text-luxe-stone">
                    <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-luxe-lime">
                      Kinetic AI Coach
                    </p>
                    Movement velocity tracks how fast you complete the lifting phase of each rep.
                    A steady drop across a set usually signals building fatigue.
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 8. Reviews — ASYMMETRIC SPOTLIGHT LAYOUT (Warm Stone #F3F4EF) */}
      <section id="reviews" className="bg-luxe-stone py-16 sm:py-24 lg:py-28 text-luxe-ink">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <Reveal>
                <span className="inline-flex items-center gap-2 rounded-full border border-amber-500/35 bg-amber-100 px-3.5 py-1 text-xs font-semibold text-amber-800">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Sample / Demo Content Only
                </span>
              </Reveal>
              <h2 className="mt-5 text-3xl font-extrabold tracking-[-0.025em] sm:text-5xl">
                <RevealLine>Feedback Section Preview</RevealLine>
              </h2>
            </div>
            <Reveal delay={140}>
              <p className="max-w-sm text-sm text-luxe-inkMuted">
                No real customer testimonials are fabricated here. Replace these sample layout
                slots once verified user reviews are collected.
              </p>
            </Reveal>
          </div>

          <div className="mt-14 grid gap-5 lg:grid-cols-12">
            <Reveal className="lg:col-span-7 flex" delay={60}>
              <article className="flex w-full flex-col justify-between rounded-[2rem] bg-luxe-dark p-8 sm:p-10 text-luxe-stone">
                <div>
                  <span className="inline-flex rounded-full bg-luxe-lime/15 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-luxe-lime">
                    {SAMPLE_REVIEWS[0].label}
                  </span>
                  <p className="mt-6 text-xl sm:text-2xl font-medium leading-relaxed text-luxe-stone">
                    {SAMPLE_REVIEWS[0].quote}
                  </p>
                </div>
                <div className="mt-8 border-t border-white/10 pt-5 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-luxe-stone">{SAMPLE_REVIEWS[0].author}</p>
                    <p className="text-xs text-luxe-muted">{SAMPLE_REVIEWS[0].role}</p>
                  </div>
                  <span className="font-mono text-4xl font-bold text-luxe-lime/30">“</span>
                </div>
              </article>
            </Reveal>

            <div className="lg:col-span-5 flex flex-col gap-5">
              {SAMPLE_REVIEWS.slice(1).map((item, i) => (
                <Reveal key={item.author} className="flex flex-1" delay={140 + i * 80}>
                  <article className="flex w-full flex-col justify-between rounded-[2rem] border border-luxe-ink/10 bg-white p-6 sm:p-7">
                    <div>
                      <span className="inline-flex rounded-full bg-luxe-stoneAlt px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-luxe-inkMuted">
                        {item.label}
                      </span>
                      <p className="mt-4 text-sm leading-relaxed text-luxe-ink">{item.quote}</p>
                    </div>
                    <div className="mt-5 border-t border-luxe-ink/10 pt-4">
                      <p className="text-sm font-bold text-luxe-ink">{item.author}</p>
                      <p className="text-xs text-luxe-inkMuted">{item.role}</p>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 9. FAQ — CLEAN OPEN HAIRLINE ACCORDION (Obsidian #0E110F) */}
      <section className="bg-luxe-dark py-16 sm:py-24 lg:py-28 text-luxe-stone border-t border-luxe-border">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <Reveal>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-luxe-surface px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-luxe-stone">
                FAQ
              </span>
            </Reveal>
            <h2 className="mt-5 text-3xl font-extrabold tracking-[-0.025em] sm:text-4xl">
              <RevealLine>Clear answers before you start.</RevealLine>
            </h2>
          </div>

          <div className="mt-12 divide-y divide-white/10 border-y border-white/10">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <Reveal key={faq.q} delay={idx * 55}>
                  <div className="py-1">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      className="flex w-full items-center justify-between gap-4 py-5 text-left text-sm sm:text-base font-bold text-luxe-stone transition-colors hover:text-luxe-lime"
                      aria-expanded={isOpen}
                    >
                      <span>{faq.q}</span>
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-all ${
                          isOpen
                            ? 'bg-luxe-lime text-luxe-ink rotate-180'
                            : 'bg-luxe-surface text-luxe-stone'
                        }`}
                      >
                        <ChevronDown className="h-4 w-4" />
                      </span>
                    </button>
                    {isOpen && (
                      <div className="pb-5 pr-12 text-sm leading-relaxed text-luxe-muted">
                        {faq.a}
                      </div>
                    )}
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 10. Minimal Editorial Footer */}
      <footer className="bg-[#090B0A] pt-16 pb-10 text-luxe-stone border-t border-luxe-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between pb-10 border-b border-luxe-border">
              <div className="max-w-md">
                <Logo variant="dark" size="lg" luxe />
                <p className="mt-4 text-sm leading-relaxed text-luxe-muted">
                  Real-time webcam movement tracking, velocity insights, English &amp; Hinglish
                  voice coaching, and structured workout reports.
                </p>
              </div>

              <p className="max-w-md rounded-2xl border border-white/10 bg-luxe-surface p-4 text-xs leading-relaxed text-luxe-muted">
                Disclaimer: KinetiQ Pro provides informational movement estimates and is not a
                medical device. Consult a qualified professional for medical or rehabilitation
                advice.
              </p>
            </div>
          </Reveal>

          <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between text-xs text-luxe-muted">
            <p>© {new Date().getFullYear()} KinetiQ Pro.</p>
            <div className="flex flex-wrap items-center gap-6 font-medium">
              <a href="#product" className="hover:text-luxe-lime transition-colors">Product</a>
              <a href="#features" className="hover:text-luxe-lime transition-colors">Features</a>
              <a href="#how-it-works" className="hover:text-luxe-lime transition-colors">How It Works</a>
              <Link to="/app" className="hover:text-luxe-lime transition-colors">Dashboard</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
