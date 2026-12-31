import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import Logo from './Logo';

const NAV_LINKS = [
  { id: 'home', label: 'Home', href: '#home' },
  { id: 'product', label: 'Product', href: '#product' },
  { id: 'features', label: 'Features', href: '#features' },
  { id: 'how-it-works', label: 'How It Works', href: '#how-it-works' },
  { id: 'reviews', label: 'Reviews', href: '#reviews' },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeId, setActiveId] = useState('home');

  useEffect(() => {
    const handleScroll = () => {
      const scrollPos = window.scrollY + 180;
      let current = 'home';
      for (const item of NAV_LINKS) {
        const el = document.getElementById(item.id);
        if (el && el.offsetTop <= scrollPos) {
          current = item.id;
        }
      }
      setActiveId(current);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-4 pt-4 sm:px-6 lg:px-8 pointer-events-none">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
        {/* Brand Pill — Always sharp high-contrast on both dark & light sections */}
        <a
          href="#home"
          aria-label="KinetiQ Pro home"
          className="pointer-events-auto inline-flex items-center rounded-full border border-luxe-ink/10 bg-white/95 px-3.5 py-2 shadow-[0_10px_28px_-10px_rgba(14,17,15,0.28)] backdrop-blur-md transition-transform hover:scale-[1.02]"
        >
          <Logo variant="light" size="sm" luxe />
        </a>

        {/* Centered Floating Pill Navigation */}
        <nav
          aria-label="Primary navigation"
          className="pointer-events-auto hidden lg:flex items-center gap-1 rounded-full border border-luxe-ink/10 bg-white/95 p-1.5 shadow-[0_10px_28px_-10px_rgba(14,17,15,0.28)] backdrop-blur-md"
        >
          {NAV_LINKS.map((item) => {
            const isActive = activeId === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                onClick={() => setActiveId(item.id)}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition-all duration-200 ${isActive
                  ? 'bg-luxe-lime text-luxe-ink shadow-sm'
                  : 'text-luxe-inkMuted hover:bg-luxe-stone hover:text-luxe-ink'
                  }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Right Action Pill + Mobile Toggle */}
        <div className="pointer-events-auto flex items-center gap-2">
          <Link
            to="/app/workout"
            className="group hidden sm:inline-flex items-center gap-2.5 rounded-full border border-luxe-ink/15 bg-luxe-lime pl-5 pr-1.5 py-1.5 text-xs font-bold text-luxe-ink shadow-[0_12px_30px_-8px_rgba(216,247,64,0.55)] transition-all duration-200 hover:bg-luxe-limeHover hover:-translate-y-0.5 hover:scale-[1.03]"
          >
            <span>Start Workout</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-luxe-ink text-luxe-lime transition-transform duration-200 group-hover:rotate-12">
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex lg:hidden h-11 w-11 items-center justify-center rounded-full border border-luxe-ink/10 bg-white/95 text-luxe-ink shadow-[0_10px_28px_-10px_rgba(14,17,15,0.28)] backdrop-blur-md focus:outline-none focus:ring-2 focus:ring-luxe-lime"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="pointer-events-auto mx-auto mt-3 max-w-md rounded-3xl border border-luxe-ink/10 bg-white/95 p-4 shadow-2xl backdrop-blur-xl lg:hidden">
          <nav className="flex flex-col space-y-1" aria-label="Mobile navigation">
            {NAV_LINKS.map((item) => {
              const isActive = activeId === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  onClick={() => {
                    setActiveId(item.id);
                    setMobileOpen(false);
                  }}
                  className={`rounded-2xl px-4 py-2.5 text-sm font-semibold transition-colors ${isActive
                    ? 'bg-luxe-lime text-luxe-ink'
                    : 'text-luxe-inkMuted hover:bg-luxe-stone hover:text-luxe-ink'
                    }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>
          <div className="mt-3 border-t border-luxe-borderLight pt-3">
            <Link
              to="/app/workout"
              onClick={() => setMobileOpen(false)}
              className="flex w-full items-center justify-between rounded-full bg-luxe-lime pl-5 pr-1.5 py-1.5 text-sm font-bold text-luxe-ink shadow-[0_12px_30px_-8px_rgba(216,247,64,0.5)] transition-colors hover:bg-luxe-limeHover"
            >
              <span>Start Workout</span>
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-luxe-ink text-luxe-lime">
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
