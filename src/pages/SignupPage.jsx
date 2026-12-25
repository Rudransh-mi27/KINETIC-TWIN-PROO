import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight, Info, ShieldCheck } from 'lucide-react';
import Logo from '../components/Logo';

export default function SignupPage() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [statusMessage, setStatusMessage] = useState(null);

  const validate = () => {
    const next = {};
    if (!name.trim()) next.name = 'Full name is required.';
    if (!email.trim()) {
      next.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Enter a valid email address.';
    }
    if (!password) {
      next.password = 'Password is required.';
    } else if (password.length < 8) {
      next.password = 'Use at least 8 characters.';
    }
    if (confirmPassword !== password) {
      next.confirmPassword = 'Passwords do not match.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setStatusMessage(null);
    if (!validate()) return;

    setStatusMessage(
      'Validation passed. No user registration backend exists yet, so no account was created. Opening the workspace preview…'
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
            Create your workspace
          </h1>
          <p className="mt-1.5 text-sm text-kinetic-muted">
            Get started with KineticTwin Pro movement tracking.
          </p>

          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-200">
            <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-300" />
            <span>
              UI preview only — no authentication backend is currently connected. Do not enter a
              sensitive real-world password.
            </span>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="signup-name" className="block text-xs font-semibold text-kinetic-muted mb-1.5">
                Full name
              </label>
              <input
                id="signup-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.name) setErrors((p) => ({ ...p, name: '' }));
                }}
                placeholder="Your name"
                className={`w-full rounded-xl border bg-[#0E2830] px-4 py-3 text-sm text-kinetic-text placeholder:text-kinetic-muted/45 focus:outline-none focus:ring-2 ${
                  errors.name
                    ? 'border-rose-400/70 focus:ring-rose-400/30'
                    : 'border-kinetic-border focus:border-kinetic-accent focus:ring-kinetic-accent/25'
                }`}
              />
              {errors.name && <p className="mt-1.5 text-xs text-rose-300">{errors.name}</p>}
            </div>

            <div>
              <label htmlFor="signup-email" className="block text-xs font-semibold text-kinetic-muted mb-1.5">
                Email address
              </label>
              <input
                id="signup-email"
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
              <label htmlFor="signup-password" className="block text-xs font-semibold text-kinetic-muted mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="signup-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((p) => ({ ...p, password: '' }));
                  }}
                  placeholder="Minimum 8 characters"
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

            <div>
              <label htmlFor="signup-confirm" className="block text-xs font-semibold text-kinetic-muted mb-1.5">
                Confirm password
              </label>
              <input
                id="signup-confirm"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (errors.confirmPassword) setErrors((p) => ({ ...p, confirmPassword: '' }));
                }}
                placeholder="Re-enter your password"
                className={`w-full rounded-xl border bg-[#0E2830] px-4 py-3 text-sm text-kinetic-text placeholder:text-kinetic-muted/45 focus:outline-none focus:ring-2 ${
                  errors.confirmPassword
                    ? 'border-rose-400/70 focus:ring-rose-400/30'
                    : 'border-kinetic-border focus:border-kinetic-accent focus:ring-kinetic-accent/25'
                }`}
              />
              {errors.confirmPassword && (
                <p className="mt-1.5 text-xs text-rose-300">{errors.confirmPassword}</p>
              )}
            </div>

            {statusMessage && (
              <div className="flex items-start gap-2 rounded-xl border border-kinetic-accent/30 bg-kinetic-accent/10 p-3 text-xs text-kinetic-accentLight">
                <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{statusMessage}</span>
              </div>
            )}

            <button type="submit" className="btn-primary w-full py-3.5">
              Continue to Workspace
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-kinetic-muted">
            Already have access?{' '}
            <Link to="/login" className="font-semibold text-kinetic-accent hover:text-kinetic-accentLight">
              Sign in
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
