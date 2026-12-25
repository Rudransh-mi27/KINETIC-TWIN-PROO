import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight, Info, ShieldCheck } from 'lucide-react';
import Logo from '../components/Logo';

export default function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [statusMessage, setStatusMessage] = useState(null);

  const validate = () => {
    const next = {};
    if (!email.trim()) {
      next.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Enter a valid email address.';
    }
    if (!password) {
      next.password = 'Password is required.';
    } else if (password.length < 6) {
      next.password = 'Password must be at least 6 characters.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setStatusMessage(null);
    if (!validate()) return;

    // Do NOT claim real authentication since no auth backend exists.
    setStatusMessage(
      'Form validation passed. No authentication backend is currently connected, so continuing opens the local dashboard workspace.'
    );
    window.setTimeout(() => {
      navigate('/app');
    }, 900);
  };

  return (
    <div className="min-h-screen bg-kinetic-bg bg-hero-radial flex flex-col justify-center px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Link to="/">
            <Logo variant="dark" size="lg" />
          </Link>
        </div>

        <div className="rounded-3xl border border-kinetic-border bg-kinetic-card/85 p-7 sm:p-8 shadow-glass backdrop-blur-md">
          <h1 className="text-2xl font-extrabold tracking-tight text-kinetic-text">
            Welcome back
          </h1>
          <p className="mt-1.5 text-sm text-kinetic-muted">
            Sign in to access your KineticTwin Pro workspace.
          </p>

          {/* Honest Auth Notice */}
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-200">
            <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-300" />
            <span>
              UI preview only — no authentication backend is currently configured. Submitting a
              valid form opens the workspace directly without creating a real account session.
            </span>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="login-email" className="block text-xs font-semibold text-kinetic-muted mb-1.5">
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors((p) => ({ ...p, email: '' }));
                }}
                placeholder="you@example.com"
                className={`w-full rounded-xl border bg-[#0E2830] px-4 py-3 text-sm text-kinetic-text placeholder:text-kinetic-muted/45 focus:outline-none focus:ring-2 ${
                  errors.email
                    ? 'border-rose-400/70 focus:ring-rose-400/30'
                    : 'border-kinetic-border focus:border-kinetic-accent focus:ring-kinetic-accent/25'
                }`}
              />
              {errors.email && <p className="mt-1.5 text-xs text-rose-300">{errors.email}</p>}
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-semibold text-kinetic-muted mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((p) => ({ ...p, password: '' }));
                  }}
                  placeholder="Enter your password"
                  className={`w-full rounded-xl border bg-[#0E2830] px-4 py-3 pr-11 text-sm text-kinetic-text placeholder:text-kinetic-muted/45 focus:outline-none focus:ring-2 ${
                    errors.password
                      ? 'border-rose-400/70 focus:ring-rose-400/30'
                      : 'border-kinetic-border focus:border-kinetic-accent focus:ring-kinetic-accent/25'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-kinetic-muted hover:text-kinetic-text"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && <p className="mt-1.5 text-xs text-rose-300">{errors.password}</p>}
            </div>

            {statusMessage && (
              <div className="flex items-start gap-2 rounded-xl border border-kinetic-accent/30 bg-kinetic-accent/10 p-3 text-xs text-kinetic-accentLight">
                <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{statusMessage}</span>
              </div>
            )}

            <button type="submit" className="btn-primary w-full py-3.5">
              Login
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-kinetic-muted">
            New to KineticTwin Pro?{' '}
            <Link to="/signup" className="font-semibold text-kinetic-accent hover:text-kinetic-accentLight">
              Create an account UI
            </Link>
          </p>
        </div>

        <p className="mt-6 text-center text-xs text-kinetic-muted">
          <Link to="/" className="hover:text-kinetic-accentLight">
            ← Back to landing page
          </Link>
        </p>
      </div>
    </div>
  );
}
