import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Bot,
  Camera,
  CheckCircle2,
  ChevronDown,
  Clock,
  Cpu,
  Gauge,
  Mail,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Volume2,
  AlertTriangle,
  MessageSquare,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import Logo from '../components/Logo';
import { EXERCISES } from '../utils/exercises';

const WHY_POINTS = [
  {
    icon: Camera,
    title: 'Zero Extra Hardware',
    description:
      'Runs right inside your browser using a standard laptop or desktop webcam — no wearables, smart mirrors, or depth sensors required.',
  },
  {
    icon: Cpu,
    title: 'On-Device Computer Vision',
    description:
      'MediaPipe Pose tracks 33 body landmarks locally in the browser so raw video stays private on your device while joint angles update in real time.',
  },
  {
    icon: Gauge,
    title: 'Velocity & Tempo Awareness',
    description:
      'Monitor eccentric and concentric movement phases alongside estimated repetition velocity to recognize fatigue trends objectively.',
  },
  {
    icon: ShieldCheck,
    title: 'Honest, Transparent Metrics',
    description:
      'No invented benchmarks or medical claims. Risk indicators and alerts are clearly presented as application-level coaching estimates.',
  },
];

const SMART_FEATURES = [
  {
    icon: Activity,
    title: '33-Landmark Skeleton Overlay',
    description:
      'Crisp HTML5 Canvas overlay renders tracked limbs, torso alignment, and primary joint angles computed with Math.atan2.',
  },
  {
    icon: Clock,
    title: 'Automatic Rep & Phase Counting',
    description:
      'State-machine tracking separates eccentric (lowering) and concentric (lifting) phases for structured repetition records.',
  },
  {
    icon: Volume2,
    title: 'Voice & Buzzer Feedback',
    description:
      'Web Speech API voice cues and Web Audio API tone alerts with a configurable 3–5 second cooldown to prevent alert fatigue.',
  },
  {
    icon: BarChart3,
    title: 'Session Velocity Analytics',
    description:
      'Backend-calculated average velocity, velocity drop percentage, risk level classification, and one-line session summaries.',
  },
  {
    icon: Bot,
    title: 'Kinetic AI Coach Workspace',
    description:
      'Dedicated chat interface with structured service layer ready to connect to a secure backend AI endpoint when available.',
  },
  {
    icon: ShieldAlert,
    title: 'Posture Condition Alerts',
    description:
      'Flags estimated back tilt, knee valgus proxy, and fatigue drop conditions per repetition for post-session review.',
  },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Select a Supported Exercise',
    description:
      'Choose Squat, Push-up, or Deadlift (confirmed by the backend API contract). Camera positioning tips guide setup.',
  },
  {
    step: '02',
    title: 'Start On-Device Camera Tracking',
    description:
      'Grant webcam permission to load MediaPipe Pose. Your live skeleton overlay and joint-angle callouts appear on canvas.',
  },
  {
    step: '03',
    title: 'Train with Real-Time Cues',
    description:
      'Each repetition tracks depth, torso lean, phase duration, and estimated velocity with cooldown-protected audio alerts.',
  },
  {
    step: '04',
    title: 'Save & Inspect Backend Reports',
    description:
      'Submit structured rep data to POST /api/sessions and explore calculated analytics, history, and detailed reports.',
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
    q: 'Does KineticTwin Pro upload or store my webcam video?',
    a: 'No. Pose detection runs directly inside your browser via MediaPipe PoseLandmarker. Only structured numeric repetition metrics (angles, durations, velocity, alerts) are sent when you explicitly save a session to the backend API.',
  },
  {
    q: 'Are posture alerts and risk scores medically validated?',
    a: 'No. All angles, knee-tracking ratios, velocity estimates, and risk scores (low, moderate, high) are application-level heuristics based on 2D webcam landmarks. They are informational training feedback and not medical diagnoses or injury assessments.',
  },
  {
    q: 'Which exercises are confirmed by the backend API?',
    a: 'The supplied backend contract supports squat, pushup, and deadlift. Lunges were mentioned in the initial frontend brief, so the UI flags them clearly as pending backend confirmation and prevents sending unsupported enum values.',
  },
  {
    q: 'Is the Kinetic AI Coach connected to a live LLM yet?',
    a: 'The frontend UI and separated chatService.js layer are complete, but the supplied backend documentation does not currently include an AI chat endpoint. Until a secure backend route is configured via VITE_AI_CHAT_ENDPOINT, the chat transparently reports that integration is pending.',
  },
  {
    q: 'Do Login and Signup connect to real user authentication?',
    a: 'No. The current backend contract does not include authentication endpoints. Login and Signup pages provide clean client-side validation and clearly indicate that authentication is not yet connected.',
  },
];

export default function LandingPage() {
  const [openFaq, setOpenFaq] = useState(0);
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' });
  const [contactNotice, setContactNotice] = useState(null);

  const handleContactSubmit = (e) => {
    e.preventDefault();
    if (!contactForm.name.trim() || !contactForm.email.includes('@') || !contactForm.message.trim()) {
      setContactNotice({
        type: 'error',
        text: 'Please complete your name, a valid email address, and a message.',
      });
      return;
    }
    setContactNotice({
      type: 'info',
      text: 'Demo contact form validated. No backend email/contact endpoint is configured in this project yet, so this message was not transmitted.',
    });
    setContactForm({ name: '', email: '', message: '' });
  };

  return (
    <div className="min-h-screen bg-kinetic-bg text-kinetic-text">
      <Navbar />
      <Hero />

      {/* 1. Why KineticTwin Pro? (LIGHT SECTION for balanced contrast) */}
      <section id="product" className="bg-kinetic-surface py-20 sm:py-24 text-kinetic-ink">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="light-badge">Why KineticTwin Pro?</span>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Precision movement intelligence without clinic-grade complexity.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-kinetic-inkMuted">
              Built for focused solo training, KineticTwin Pro combines browser-native computer
              vision with structured backend workout analytics.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {WHY_POINTS.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="rounded-2xl border border-kinetic-borderLight bg-white p-6 shadow-cardLight transition-all duration-200 hover:-translate-y-1 hover:border-teal-600/25"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-kinetic-bg text-kinetic-accent">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-5 text-base font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-kinetic-inkMuted">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Smart AI Features (DARK SECTION) */}
      <section id="features" className="bg-kinetic-bg py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <span className="surface-badge">
                <Sparkles className="h-3.5 w-3.5 text-kinetic-accent" />
                Smart AI Features
              </span>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
                Every core system engineered for real-time coaching.
              </h2>
            </div>
            <Link to="/app" className="btn-secondary-dark self-start md:self-auto">
              Launch Dashboard
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {SMART_FEATURES.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="rounded-2xl border border-kinetic-border bg-kinetic-card/75 p-6 shadow-soft transition-all duration-200 hover:bg-kinetic-cardHover hover:-translate-y-0.5"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-kinetic-accent/15 text-kinetic-accent border border-kinetic-accent/25">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-5 text-base font-bold text-kinetic-text">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-kinetic-muted">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. How It Works (LIGHT SECTION) */}
      <section id="how-it-works" className="bg-white py-20 sm:py-24 text-kinetic-ink">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <span className="light-badge">How It Works</span>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
              From webcam frame to structured session report.
            </h2>
          </div>

          <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS.map((item) => (
              <div
                key={item.step}
                className="relative rounded-2xl border border-kinetic-borderLight bg-kinetic-surface p-6"
              >
                <span className="font-mono text-2xl font-bold text-teal-700/80">{item.step}</span>
                <h3 className="mt-4 text-base font-bold">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-kinetic-inkMuted">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Supported Exercises (DARK SECTION) */}
      <section className="bg-kinetic-secondary py-20 sm:py-24 border-y border-kinetic-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="surface-badge">Supported Exercises</span>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Aligned with the confirmed backend contract.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-kinetic-muted">
              Exercise enums are strictly validated before session submission so unsupported
              values are never silently sent to the API.
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {EXERCISES.map((ex) => (
              <div
                key={ex.id}
                className={`flex flex-col justify-between rounded-2xl border p-5 ${
                  ex.backendSupported
                    ? 'border-kinetic-border bg-kinetic-card/85'
                    : 'border-amber-400/35 bg-amber-500/5 border-dashed'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-kinetic-muted">{ex.primaryJoint}</span>
                    {ex.backendSupported ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300 border border-emerald-400/30">
                        <CheckCircle2 className="h-3 w-3" />
                        API Ready
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-amber-300 border border-amber-400/30">
                        <AlertTriangle className="h-3 w-3" />
                        Confirm Backend
                      </span>
                    )}
                  </div>
                  <h3 className="mt-3 text-lg font-bold text-kinetic-text">{ex.label}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-kinetic-muted">{ex.description}</p>
                </div>

                <div className="mt-5 border-t border-white/10 pt-3 flex items-center justify-between text-[11px] font-mono text-kinetic-accentLight">
                  <span>enum: {ex.backendValue || 'unconfirmed'}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Live Workout Tracking Preview (LIGHT SECTION) */}
      <section className="bg-kinetic-surface py-20 sm:py-24 text-kinetic-ink">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <span className="light-badge">Interface Preview</span>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
                Live Workout Tracking Studio
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-kinetic-inkMuted">
                Start your camera, pick a confirmed exercise, and watch live skeleton landmarks,
                joint-angle callouts, phase transitions, estimated velocity, and posture alerts
                side-by-side without cluttered menus.
              </p>
              <ul className="mt-6 space-y-2.5 text-sm text-kinetic-ink">
                {[
                  'Mirror-corrected HTML5 canvas skeleton overlay',
                  'Real Math.atan2 joint-angle & back-tilt tracking',
                  'Eccentric / concentric phase breakdown per rep',
                  'Direct save to POST /api/sessions upon confirmation',
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-teal-600" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
              <Link
                to="/app/workout"
                className="mt-8 inline-flex items-center gap-2 rounded-full bg-kinetic-bg px-6 py-3 text-sm font-semibold text-kinetic-text transition-all hover:bg-kinetic-secondary"
              >
                Open Live Workout
                <ArrowRight className="h-4 w-4 text-kinetic-accent" />
              </Link>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-3xl border border-kinetic-borderLight bg-kinetic-bg p-5 sm:p-6 shadow-cardLight text-kinetic-text">
                <div className="flex items-center justify-between border-b border-kinetic-border pb-3">
                  <span className="font-mono text-xs text-kinetic-accentLight">
                    /app/workout · Layout Preview
                  </span>
                  <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-medium text-kinetic-muted">
                    No live data shown here
                  </span>
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-12">
                  <div className="sm:col-span-8 flex aspect-[16/10] flex-col items-center justify-center rounded-2xl border border-dashed border-kinetic-accent/30 bg-[#0B2026] p-4 text-center">
                    <Camera className="h-8 w-8 text-kinetic-accent/70" />
                    <p className="mt-2 text-xs font-semibold text-kinetic-text">
                      Webcam + 33-Landmark Canvas Area
                    </p>
                    <p className="mt-1 text-[11px] text-kinetic-muted">
                      Activates only when you grant camera permission
                    </p>
                  </div>
                  <div className="sm:col-span-4 grid grid-cols-2 sm:grid-cols-1 gap-2.5">
                    {['Reps', 'Phase', 'Primary Angle', 'Velocity'].map((m) => (
                      <div
                        key={m}
                        className="rounded-xl border border-kinetic-border bg-kinetic-card/75 px-3 py-2.5"
                      >
                        <p className="text-[10px] uppercase tracking-wider text-kinetic-muted">
                          {m}
                        </p>
                        <p className="mt-1 font-mono text-sm font-semibold text-kinetic-accentLight">
                          —
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Performance Analytics Preview (DARK SECTION) */}
      <section className="bg-kinetic-bg py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="order-2 lg:order-1 lg:col-span-7">
              <div className="rounded-3xl border border-kinetic-border bg-kinetic-card/70 p-6 shadow-glass">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-kinetic-border pb-3">
                  <div>
                    <p className="text-sm font-bold text-kinetic-text">Analytics Dashboard Architecture</p>
                    <p className="text-xs text-kinetic-muted">
                      Populated strictly from GET /api/sessions & /sessions/:id/report
                    </p>
                  </div>
                  <span className="rounded-full border border-kinetic-accent/30 bg-kinetic-accent/10 px-2.5 py-0.5 text-[10px] font-semibold text-kinetic-accentLight">
                    Conceptual Preview
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { k: 'Avg Velocity', v: 'Backend Calc' },
                    { k: 'Velocity Drop', v: 'Backend Calc' },
                    { k: 'Risk Level', v: 'Low / Mod / High' },
                    { k: 'Fatigue At Rep', v: 'Auto Detected' },
                  ].map((item) => (
                    <div
                      key={item.k}
                      className="rounded-xl border border-white/10 bg-[#102D35]/70 p-3"
                    >
                      <p className="text-[10px] uppercase tracking-wider text-kinetic-muted">
                        {item.k}
                      </p>
                      <p className="mt-1.5 font-mono text-xs font-semibold text-kinetic-accentLight">
                        {item.v}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-5 rounded-2xl border border-white/10 bg-[#0D252C]/80 p-5">
                  <div className="flex items-end justify-between gap-2 h-28 px-2" aria-hidden="true">
                    {[72, 68, 65, 62, 58, 54, 49, 44].map((h, i) => (
                      <div key={i} className="flex-1 flex flex-col items-center gap-1.5">
                        <div
                          className="w-full rounded-t-md bg-gradient-to-t from-kinetic-accent/25 to-kinetic-accent/75"
                          style={{ height: `${h}%` }}
                        />
                        <span className="font-mono text-[9px] text-kinetic-muted/70">R{i + 1}</span>
                      </div>
                    ))}
                  </div>
                  <p className="mt-3 text-center text-[11px] text-kinetic-muted">
                    Illustrative bar shape only — actual charts render exclusively from saved backend sessions.
                  </p>
                </div>
              </div>
            </div>

            <div className="order-1 lg:order-2 lg:col-span-5">
              <span className="surface-badge">Performance Analytics Preview</span>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
                Turn raw repetitions into readable trends.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-kinetic-muted">
                Every saved session automatically receives backend-computed average velocity,
                velocity drop percentage, risk classification, and a concise insight summary so
                you can review pacing and posture across workouts.
              </p>
              <Link to="/app/analytics" className="btn-primary mt-8">
                Explore Analytics
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 7. AI Fitness Assistant Preview (LIGHT SECTION) */}
      <section className="bg-white py-20 sm:py-24 text-kinetic-ink">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <span className="light-badge">AI Fitness Assistant Preview</span>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
                Meet Kinetic AI Coach
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-kinetic-inkMuted">
                A dedicated coaching chat workspace with suggested technique prompts, message
                history, timestamps, and a cleanly separated{' '}
                <code className="rounded bg-kinetic-surface px-1.5 py-0.5 font-mono text-xs text-kinetic-bg">
                  chatService.js
                </code>{' '}
                layer ready for your future backend AI endpoint.
              </p>
              <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
                <span>
                  Backend chat integration is currently pending. No private API keys are exposed in
                  the browser, and the UI clearly informs users until an endpoint is configured.
                </span>
              </div>
              <Link
                to="/app/chat"
                className="mt-7 inline-flex items-center gap-2 rounded-full bg-kinetic-bg px-6 py-3 text-sm font-semibold text-kinetic-text hover:bg-kinetic-secondary transition-colors"
              >
                <MessageSquare className="h-4 w-4 text-kinetic-accent" />
                Open Kinetic AI Coach
              </Link>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-3xl border border-kinetic-borderLight bg-kinetic-surface p-5 sm:p-6 shadow-cardLight">
                <div className="flex items-center gap-3 border-b border-kinetic-borderLight pb-3.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-kinetic-bg text-kinetic-accent">
                    <Bot className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-kinetic-ink">Kinetic AI Coach</p>
                    <p className="text-xs text-amber-700 font-medium">
                      Awaiting backend chat endpoint
                    </p>
                  </div>
                </div>
                <div className="mt-4 space-y-3 text-xs sm:text-sm">
                  <div className="ml-auto max-w-[78%] rounded-2xl rounded-tr-sm bg-kinetic-bg px-4 py-2.5 text-kinetic-text">
                    What does movement velocity mean?
                  </div>
                  <div className="mr-auto max-w-[85%] rounded-2xl rounded-tl-sm border border-amber-200 bg-amber-50 px-4 py-3 text-amber-950">
                    <p className="font-semibold text-amber-800 text-xs uppercase tracking-wide mb-1">
                      Integration Pending Preview
                    </p>
                    AI responses activate once <code className="font-mono">VITE_AI_CHAT_ENDPOINT</code>{' '}
                    points to a live backend service.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. Testimonials Section — CLEARLY LABELED SAMPLE / DEMO CONTENT (DARK SECTION) */}
      <section id="reviews" className="bg-kinetic-secondary py-20 sm:py-24 border-y border-kinetic-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-300">
                Sample / Demo Content Only
              </span>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
                Feedback Section Preview
              </h2>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-kinetic-muted">
              No real customer testimonials are fabricated here. Replace these sample layout slots
              once verified beta-user feedback is collected.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {SAMPLE_REVIEWS.map((item) => (
              <div
                key={item.author}
                className="flex flex-col justify-between rounded-2xl border border-kinetic-border bg-kinetic-card/80 p-6"
              >
                <div>
                  <span className="inline-block rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-kinetic-accentLight">
                    {item.label}
                  </span>
                  <p className="mt-4 text-sm leading-relaxed text-kinetic-text/90 italic">
                    {item.quote}
                  </p>
                </div>
                <div className="mt-6 border-t border-white/10 pt-3">
                  <p className="text-sm font-bold text-kinetic-text">{item.author}</p>
                  <p className="text-xs text-kinetic-muted">{item.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. FAQ Section (LIGHT SECTION) */}
      <section className="bg-kinetic-surface py-20 sm:py-24 text-kinetic-ink">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="light-badge">FAQ</span>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="mt-10 space-y-3">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={faq.q}
                  className="overflow-hidden rounded-2xl border border-kinetic-borderLight bg-white shadow-sm"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-semibold text-sm sm:text-base text-kinetic-ink hover:bg-kinetic-surface/60 transition-colors"
                    aria-expanded={isOpen}
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-teal-700 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-kinetic-borderLight px-5 py-4 text-sm leading-relaxed text-kinetic-inkMuted">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 10. Contact + Footer (DARK SECTION) */}
      <footer id="contact" className="bg-[#0B2026] pt-20 pb-10 text-kinetic-text border-t border-kinetic-border">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-12 pb-16 border-b border-kinetic-border">
            <div className="lg:col-span-5">
              <Logo variant="dark" size="lg" />
              <p className="mt-4 max-w-md text-sm leading-relaxed text-kinetic-muted">
                Your AI-Powered Personal Fitness Intelligence Platform. Real-time webcam movement
                tracking, velocity insights, and structured workout reports.
              </p>
              <div className="mt-6 space-y-2.5 text-sm text-kinetic-muted">
                <p className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 text-kinetic-accent" />
                  <span>contact@kinetictwin.example (placeholder)</span>
                </p>
                <p className="flex items-center gap-2.5">
                  <MapPin className="h-4 w-4 text-kinetic-accent" />
                  <span>Browser-first AI Fitness SaaS Architecture</span>
                </p>
              </div>
              <p className="mt-6 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs leading-relaxed text-kinetic-muted">
                Disclaimer: KineticTwin Pro provides informational movement estimates and is not a
                medical device. Consult a qualified professional for medical or rehabilitation
                advice.
              </p>
            </div>

            {/* Contact Form UI */}
            <div className="lg:col-span-7">
              <form
                onSubmit={handleContactSubmit}
                className="rounded-3xl border border-kinetic-border bg-kinetic-card/60 p-6 sm:p-8"
                noValidate
              >
                <h3 className="text-lg font-bold">Send a Message</h3>
                <p className="mt-1 text-xs text-kinetic-muted">
                  Frontend-validated form — configure a backend contact route to deliver messages.
                </p>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="contact-name" className="block text-xs font-medium text-kinetic-muted mb-1.5">
                      Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={contactForm.name}
                      onChange={(e) => setContactForm((p) => ({ ...p, name: e.target.value }))}
                      placeholder="Your name"
                      className="w-full rounded-xl border border-kinetic-border bg-[#0E2830] px-3.5 py-2.5 text-sm text-kinetic-text placeholder:text-kinetic-muted/50 focus:border-kinetic-accent focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-email" className="block text-xs font-medium text-kinetic-muted mb-1.5">
                      Email
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      value={contactForm.email}
                      onChange={(e) => setContactForm((p) => ({ ...p, email: e.target.value }))}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-kinetic-border bg-[#0E2830] px-3.5 py-2.5 text-sm text-kinetic-text placeholder:text-kinetic-muted/50 focus:border-kinetic-accent focus:outline-none"
                    />
                  </div>
                </div>

                <div className="mt-4">
                  <label htmlFor="contact-msg" className="block text-xs font-medium text-kinetic-muted mb-1.5">
                    Message
                  </label>
                  <textarea
                    id="contact-msg"
                    rows={3}
                    value={contactForm.message}
                    onChange={(e) => setContactForm((p) => ({ ...p, message: e.target.value }))}
                    placeholder="Ask about KineticTwin Pro or backend setup…"
                    className="w-full rounded-xl border border-kinetic-border bg-[#0E2830] px-3.5 py-2.5 text-sm text-kinetic-text placeholder:text-kinetic-muted/50 focus:border-kinetic-accent focus:outline-none"
                  />
                </div>

                {contactNotice && (
                  <p
                    className={`mt-3 rounded-xl border px-3 py-2 text-xs ${
                      contactNotice.type === 'error'
                        ? 'border-rose-400/35 bg-rose-500/10 text-rose-200'
                        : 'border-amber-400/35 bg-amber-500/10 text-amber-200'
                    }`}
                  >
                    {contactNotice.text}
                  </p>
                )}

                <button type="submit" className="btn-primary mt-5 !px-6 !py-2.5">
                  Validate Message
                </button>
              </form>
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between text-xs text-kinetic-muted">
            <p>© {new Date().getFullYear()} KineticTwin Pro. Built with React, Vite & Tailwind CSS.</p>
            <div className="flex flex-wrap items-center gap-5">
              <a href="#product" className="hover:text-kinetic-accentLight">Product</a>
              <a href="#features" className="hover:text-kinetic-accentLight">Features</a>
              <a href="#how-it-works" className="hover:text-kinetic-accentLight">How It Works</a>
              <Link to="/login" className="hover:text-kinetic-accentLight">Login</Link>
              <Link to="/app" className="hover:text-kinetic-accentLight">Dashboard</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
