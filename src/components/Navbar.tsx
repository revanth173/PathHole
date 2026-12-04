import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { ROLE_HOME_ROUTES } from '../utils/statusConfig';

export function Navbar() {
  const { currentUser } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const ctaTarget = currentUser ? ROLE_HOME_ROUTES[currentUser.role] : '/login';
  const ctaLabel = currentUser ? 'Open Dashboard' : 'Sign In';

  const navLinks = [
    { label: 'How It Works', to: '/#how-it-works' },
    { label: 'Transparency', to: '/transparency' },
    { label: 'Stakeholders', to: '/#stakeholders' },
    { label: 'Register', to: '/register' },
  ];

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <Link
          to="/"
          className="font-display text-lg font-bold tracking-tight text-[#142B49] whitespace-nowrap shrink-0"
        >
          ROADCARE
        </Link>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          {navLinks.map((item) => {
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#142B49] ${
                  active ? 'text-[#142B49] underline underline-offset-4' : ''
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to={ctaTarget}
            className="hidden sm:inline-flex items-center px-4 py-2 rounded-lg bg-[#142B49] text-white text-xs font-semibold hover:bg-[#0F2138] transition-colors whitespace-nowrap shrink-0"
          >
            {ctaLabel}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="md:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
          {navLinks.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className="block py-2 text-sm font-medium text-slate-700 hover:text-[#142B49]"
            >
              {item.label}
            </Link>
          ))}
          <Link
            to={ctaTarget}
            onClick={() => setMobileOpen(false)}
            className="block mt-2 text-center px-4 py-2.5 rounded-lg bg-[#142B49] text-white text-sm font-semibold"
          >
            {ctaLabel}
          </Link>
        </div>
      )}
    </header>
  );
}
