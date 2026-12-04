import React, { useState } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { PublicLayout } from '../../layouts/PublicLayout';
import { UserRole } from '../../types';
import { ROLE_HOME_ROUTES } from '../../utils/statusConfig';

const DEMO_ACCOUNTS: {
  role: UserRole;
  title: string;
  name: string;
  email: string;
  password: string;
  scope: string;
}[] = [
  {
    role: 'CITIZEN',
    title: 'Citizen Demo',
    name: 'Ramesh Kulkarni',
    email: 'citizen@roadcare.demo',
    password: 'Demo@123',
    scope: 'Report potholes, track repairs, submit ratings',
  },
  {
    role: 'AUTHORITY',
    title: 'Panchayat Authority Demo',
    name: 'Kavita Rao (PDO)',
    email: 'authority@roadcare.demo',
    password: 'Demo@123',
    scope: 'Verify reports, set budgets, award bids, inspect work',
  },
  {
    role: 'CONTRACTOR',
    title: 'Contractor Demo',
    name: 'Surya Civil Infra Pvt. Ltd.',
    email: 'contractor@roadcare.demo',
    password: 'Demo@123',
    scope: 'Bid on open tenders, upload stage photos, file completion',
  },
  {
    role: 'ADMIN',
    title: 'Administrator Demo',
    name: 'Vikramaditya Nair',
    email: 'admin@roadcare.demo',
    password: 'Demo@123',
    scope: 'Verify accounts, audit logs, manage escalations & duplicates',
  },
];

export function LoginPage() {
  const { login, showToast } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = (location.state as { from?: string } | null)?.from;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isPathAllowedForRole = (path: string, role: UserRole): boolean => {
    if (path.startsWith('/citizen')) return role === 'CITIZEN';
    if (path.startsWith('/authority')) return role === 'AUTHORITY' || role === 'ADMIN';
    if (path.startsWith('/contractor')) return role === 'CONTRACTOR';
    if (path.startsWith('/admin')) return role === 'ADMIN';
    return path !== '/login' && path !== '/register';
  };

  const performSignIn = async (targetEmail: string, targetPassword: string) => {
    setError(null);
    setSubmitting(true);
    try {
      const user = await login({ email: targetEmail, password: targetPassword });
      showToast(`Signed in as ${user.name}`);
      const destination =
        fromPath && isPathAllowedForRole(fromPath, user.role)
          ? fromPath
          : ROLE_HOME_ROUTES[user.role];
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Please enter both email address and password.');
      return;
    }
    await performSignIn(email, password);
  };

  return (
    <PublicLayout>
      <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Sign In Form */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 sm:p-8 space-y-6">
            <div>
              <div className="w-10 h-10 rounded-lg bg-[#142B49] text-white flex items-center justify-center mb-4">
                <Lock className="w-5 h-5" />
              </div>
              <h1 className="font-display text-2xl font-bold text-[#142B49]">
                Sign In to ROADCARE
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Access your Citizen, Panchayat Authority, Contractor, or Admin
                workspace.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@roadcare.demo"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#142B49]/20 focus:border-[#142B49]"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#142B49]/20 focus:border-[#142B49]"
                />
              </div>

              {error && (
                <p className="text-xs text-red-600 font-medium bg-red-50 border border-red-200 rounded-md px-3 py-2">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-lg bg-[#142B49] text-white text-sm font-semibold hover:bg-[#0F2138] disabled:opacity-60 transition-colors"
              >
                {submitting ? 'Signing In...' : 'Sign In'}
              </button>
            </form>

            <div className="pt-4 border-t border-slate-200 text-xs text-slate-600 flex items-center justify-between">
              <span>New citizen or contractor?</span>
              <Link
                to="/register"
                className="font-semibold text-[#142B49] hover:text-[#F59E0B]"
              >
                Create an Account
              </Link>
            </div>
          </div>

          {/* Clearly Labeled Demo Accounts */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6 sm:p-8 space-y-5">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Demo Accounts (Hackathon & Reviewer Access)
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Select any sample role below to autofill credentials and sign
                  directly into that role’s dashboard.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {DEMO_ACCOUNTS.map((acc) => (
                <div
                  key={acc.role}
                  className="p-4 rounded-lg border border-slate-200 bg-[#F5F7FA] flex flex-col justify-between space-y-3"
                >
                  <div>
                    <p className="text-xs font-bold text-[#142B49]">
                      {acc.title}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-slate-900">
                      {acc.name}
                    </p>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                      {acc.scope}
                    </p>
                    <div className="mt-2.5 pt-2.5 border-t border-slate-200 text-[11px] font-mono text-slate-600 space-y-0.5">
                      <div>Email: {acc.email}</div>
                      <div>Pass: {acc.password}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => {
                        setEmail(acc.email);
                        setPassword(acc.password);
                        performSignIn(acc.email, acc.password);
                      }}
                      className="flex-1 py-2 px-3 rounded-md bg-[#142B49] text-white text-xs font-semibold hover:bg-[#0F2138] transition-colors"
                    >
                      Sign In as {acc.role === 'AUTHORITY' ? 'Authority' : acc.role.charAt(0) + acc.role.slice(1).toLowerCase()}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
