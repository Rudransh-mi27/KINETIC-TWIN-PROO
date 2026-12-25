import { Activity, Gauge, ScanLine, ShieldCheck } from 'lucide-react';

/**
 * Custom biomechanical vector hero visual.
 * Depicts an articulated squat posture wireframe inspired by 33-landmark pose tracking.
 * Clearly labeled as a conceptual interface illustration — no fabricated user metrics.
 */
export default function HeroVisual() {
  return (
    <div className="relative mx-auto w-full max-w-[520px] select-none">
      {/* Subtle ambient glow */}
      <div
        className="pointer-events-none absolute -inset-6 rounded-[2.5rem] bg-gradient-to-tr from-kinetic-accent/15 via-transparent to-kinetic-accentLight/10 blur-2xl"
        aria-hidden="true"
      />

      {/* Main viewport card */}
      <div className="relative overflow-hidden rounded-[2rem] border border-kinetic-border bg-gradient-to-b from-[#173E46]/90 to-[#0C232A]/95 p-6 sm:p-8 shadow-glass">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3 border-b border-kinetic-border pb-4">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-kinetic-accent/80" />
            <span className="text-xs font-mono uppercase tracking-wider text-kinetic-muted">
              Pose Tracking Viewport
            </span>
          </div>
          <span className="rounded-full border border-kinetic-accent/25 bg-kinetic-accent/10 px-2.5 py-0.5 text-[11px] font-medium text-kinetic-accentLight">
            Conceptual Preview
          </span>
        </div>

        {/* SVG biomechanical athlete squat illustration */}
        <div className="relative mt-4 flex items-center justify-center">
          <svg
            viewBox="0 0 380 340"
            className="w-full h-auto max-h-[320px]"
            role="img"
            aria-label="Conceptual biomechanical pose tracking wireframe illustrating joint angle arcs and body landmarks"
          >
            <defs>
              <radialGradient id="twinGlow" cx="50%" cy="48%" r="45%">
                <stop offset="0%" stopColor="#77D8D0" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#102D35" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="boneGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#A5E8E2" />
                <stop offset="100%" stopColor="#77D8D0" />
              </linearGradient>
            </defs>

            {/* Coordinate rings */}
            <circle cx="190" cy="175" r="130" fill="url(#twinGlow)" />
            <circle
              cx="190"
              cy="175"
              r="128"
              fill="none"
              stroke="rgba(165,232,226,0.12)"
              strokeDasharray="4 6"
            />
            <circle
              cx="190"
              cy="175"
              r="88"
              fill="none"
              stroke="rgba(165,232,226,0.09)"
            />

            {/* Subtle horizontal calibration floor */}
            <line
              x1="56"
              y1="296"
              x2="324"
              y2="296"
              stroke="rgba(165,232,226,0.25)"
              strokeWidth="1.5"
              strokeDasharray="6 6"
            />

            {/* Vertical torso alignment reference guide */}
            <line
              x1="158"
              y1="52"
              x2="158"
              y2="296"
              stroke="rgba(119,216,208,0.18)"
              strokeWidth="1"
              strokeDasharray="3 5"
            />

            {/* Joint angle arc at Hip */}
            <path
              d="M 164 176 A 32 32 0 0 1 190 198"
              fill="none"
              stroke="#A5E8E2"
              strokeWidth="2"
              strokeDasharray="3 3"
              opacity="0.85"
            />
            {/* Joint angle arc at Knee */}
            <path
              d="M 218 205 A 28 28 0 0 1 218 248"
              fill="none"
              stroke="#77D8D0"
              strokeWidth="2.2"
              opacity="0.9"
            />

            {/* Articulated biomechanical silhouette (squat posture) */}
            <g stroke="url(#boneGrad)" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
              {/* Rear leg (subtle depth) */}
              <path d="M150 202 L222 212 L202 292 L228 292" stroke="#77D8D0" strokeOpacity="0.4" strokeWidth="3.2" />
              {/* Rear arm */}
              <path d="M196 116 L248 134 L274 128" stroke="#77D8D0" strokeOpacity="0.4" strokeWidth="3" />

              {/* Torso */}
              <line x1="196" y1="114" x2="158" y2="202" />
              {/* Neck */}
              <line x1="196" y1="114" x2="210" y2="86" />
              {/* Front Arm (extended for balance) */}
              <path d="M196 114 L246 132 L286 124" />
              {/* Front Leg (thigh + shin + foot) */}
              <path d="M158 202 L238 220 L214 292 L248 292" />
            </g>

            {/* Head node */}
            <circle cx="215" cy="76" r="16" fill="#173E46" stroke="#A5E8E2" strokeWidth="2.5" />
            <circle cx="221" cy="74" r="2.2" fill="#77D8D0" />

            {/* Key MediaPipe-style landmark joints */}
            {[
              { x: 196, y: 114, r: 5.5, label: 'Shoulder' },
              { x: 246, y: 132, r: 4.5, label: 'Elbow' },
              { x: 286, y: 124, r: 4, label: 'Wrist' },
              { x: 158, y: 202, r: 6, label: 'Hip' },
              { x: 238, y: 220, r: 6, label: 'Knee' },
              { x: 214, y: 292, r: 5, label: 'Ankle' },
              { x: 248, y: 292, r: 4, label: 'Foot' },
            ].map((node) => (
              <g key={node.label}>
                <circle cx={node.x} cy={node.y} r={node.r + 4} fill="#77D8D0" fillOpacity="0.16" />
                <circle cx={node.x} cy={node.y} r={node.r} fill="#F5FAFA" stroke="#102D35" strokeWidth="2" />
              </g>
            ))}

            {/* Clean angle annotations */}
            <g className="font-mono">
              <rect x="94" y="164" width="66" height="22" rx="6" fill="#102D35" fillOpacity="0.88" stroke="#77D8D0" strokeOpacity="0.4" />
              <text x="127" y="179" textAnchor="middle" fill="#A5E8E2" fontSize="10" fontWeight="500">
                HIP θ
              </text>

              <rect x="252" y="209" width="72" height="22" rx="6" fill="#102D35" fillOpacity="0.88" stroke="#77D8D0" strokeOpacity="0.4" />
              <text x="288" y="224" textAnchor="middle" fill="#A5E8E2" fontSize="10" fontWeight="500">
                KNEE θ
              </text>

              <rect x="76" y="88" width="90" height="22" rx="6" fill="#102D35" fillOpacity="0.88" stroke="#77D8D0" strokeOpacity="0.3" />
              <text x="121" y="103" textAnchor="middle" fill="#B6C9CC" fontSize="9.5">
                BACK TILT °
              </text>
            </g>
          </svg>
        </div>

        {/* Bottom capability strip (no fake metrics) */}
        <div className="mt-4 grid grid-cols-3 gap-2.5 border-t border-kinetic-border pt-4">
          {[
            { label: 'Landmarks', value: '33 pts' },
            { label: 'Angles', value: 'atan2' },
            { label: 'Audio Cues', value: '3–5s cd' },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-white/5 bg-white/[0.03] px-3 py-2 text-center"
            >
              <p className="font-mono text-sm font-semibold text-kinetic-accentLight">{item.value}</p>
              <p className="mt-0.5 text-[11px] text-kinetic-muted">{item.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Floating feature indicators */}
      <div className="hidden sm:flex animate-float-slow absolute -left-8 top-14 items-center gap-2.5 rounded-2xl border border-kinetic-border bg-[#173E46]/92 px-3.5 py-2.5 shadow-glass backdrop-blur-md">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-kinetic-accent/15 text-kinetic-accent">
          <ScanLine className="h-4 w-4" />
        </div>
        <div>
          <p className="text-xs font-semibold text-kinetic-text">Pose Detection</p>
          <p className="text-[11px] text-kinetic-muted">MediaPipe 33-point</p>
        </div>
      </div>

      <div className="hidden sm:flex animate-float-delayed absolute -right-6 bottom-24 items-center gap-2.5 rounded-2xl border border-kinetic-border bg-[#173E46]/92 px-3.5 py-2.5 shadow-glass backdrop-blur-md">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-kinetic-accent/15 text-kinetic-accent">
          <Gauge className="h-4 w-4" />
        </div>
        <div>
          <p className="text-xs font-semibold text-kinetic-text">Velocity Tracking</p>
          <p className="text-[11px] text-kinetic-muted">Eccentric & concentric</p>
        </div>
      </div>

      <div className="hidden md:flex animate-float-slow absolute -left-4 bottom-6 items-center gap-2 rounded-full border border-kinetic-accent/25 bg-[#102D35]/95 px-3.5 py-1.5 shadow-soft backdrop-blur-md">
        <ShieldCheck className="h-3.5 w-3.5 text-kinetic-accent" />
        <span className="text-[11px] font-medium text-kinetic-text/90">
          On-device browser tracking
        </span>
      </div>

      <div className="hidden md:flex absolute right-4 -top-4 items-center gap-1.5 rounded-full border border-kinetic-border bg-[#173E46]/95 px-3 py-1.5 shadow-soft backdrop-blur-md">
        <Activity className="h-3.5 w-3.5 text-kinetic-accent" />
        <span className="text-[11px] font-medium text-kinetic-muted">Real-time canvas overlay</span>
      </div>
    </div>
  );
}
