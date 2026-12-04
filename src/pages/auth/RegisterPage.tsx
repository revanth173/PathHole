import React, { useState } from 'react';
import { ShieldAlert, UserPlus } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { PublicLayout } from '../../layouts/PublicLayout';
import { ROLE_HOME_ROUTES } from '../../utils/statusConfig';

export function RegisterPage() {
  const { register, showToast } = useApp();
  const navigate = useNavigate();

  const [accountType, setAccountType] = useState<'CITIZEN' | 'CONTRACTOR'>(
    'CITIZEN'
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [villageOrJurisdiction, setVillageOrJurisdiction] = useState('');
  const [password, setPassword] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [yearsExperience, setYearsExperience] = useState('3');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (
      !name.trim() ||
      !email.trim() ||
      !phone.trim() ||
      !villageOrJurisdiction.trim() ||
      password.length < 6
    ) {
      setError(
        'Please complete all required fields and choose a password of at least 6 characters.'
      );
      return;
    }

    if (accountType === 'CONTRACTOR' && (!companyName.trim() || !licenseNumber.trim())) {
      setError(
        'Contractor registration requires firm name and PWD/Panchayat license number.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const user = await register({
        name,
        email,
        phone,
        villageOrJurisdiction,
        password,
        accountType,
        companyName,
        licenseNumber,
        specialization,
        yearsExperience: Number(yearsExperience) || 1,
      });

      showToast(
        accountType === 'CONTRACTOR'
          ? 'Contractor profile created and submitted for Admin verification.'
          : 'Citizen account registered successfully.'
      );
      navigate(ROLE_HOME_ROUTES[user.role], { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 space-y-6">
          <div>
            <div className="w-10 h-10 rounded-lg bg-[#142B49] text-white flex items-center justify-center mb-4">
              <UserPlus className="w-5 h-5" />
            </div>
            <h1 className="font-display text-2xl font-bold text-[#142B49]">
              Register for ROADCARE
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Create a Citizen account to report road damage or apply as a
              Contractor firm.
            </p>
          </div>

          <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600">
            <ShieldAlert className="w-4 h-4 text-[#142B49] shrink-0 mt-0.5" />
            <span>
              Public registration only provisions <strong>Citizen</strong>{' '}
              accounts or <strong>Pending Contractor</strong> applications.
              Panchayat Authority and Administrator accounts are provisioned
              strictly by District Governance.
            </span>
          </div>

          {/* Account Type Selector */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setAccountType('CITIZEN')}
              className={`py-2 px-3 rounded-md text-xs font-semibold transition-colors ${
                accountType === 'CITIZEN'
                  ? 'bg-white text-[#142B49] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Citizen Account
            </button>
            <button
              type="button"
              onClick={() => setAccountType('CONTRACTOR')}
              className={`py-2 px-3 rounded-md text-xs font-semibold transition-colors ${
                accountType === 'CONTRACTOR'
                  ? 'bg-white text-[#142B49] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Contractor Firm
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Pranav Joshi"
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98XXX XXXXX"
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Email Address *
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {accountType === 'CITIZEN'
                    ? 'Village / Gram Panchayat *'
                    : 'Primary Service District *'}
                </label>
                <input
                  type="text"
                  value={villageOrJurisdiction}
                  onChange={(e) => setVillageOrJurisdiction(e.target.value)}
                  placeholder="e.g. Sevagram Gram Panchayat"
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>
            </div>

            {accountType === 'CONTRACTOR' && (
              <div className="pt-3 border-t border-slate-200 space-y-4">
                <p className="text-xs font-semibold text-[#142B49]">
                  Contractor Registration & License Verification Details
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Registered Firm Name *
                    </label>
                    <input
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="e.g. Vidarbha Infra Works"
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      PWD / Panchayat License Number *
                    </label>
                    <input
                      type="text"
                      value={licenseNumber}
                      onChange={(e) => setLicenseNumber(e.target.value)}
                      placeholder="PWD-MH-2026-XXXX"
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm font-mono"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Roadwork Specialization
                    </label>
                    <input
                      type="text"
                      value={specialization}
                      onChange={(e) => setSpecialization(e.target.value)}
                      placeholder="Hot-mix bitumen, culvert repair"
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Years of Experience
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={yearsExperience}
                      onChange={(e) => setYearsExperience(e.target.value)}
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm font-mono tabular-nums"
                    />
                  </div>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password (min. 6 characters) *
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a secure password"
                className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm"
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
              {submitting
                ? 'Creating Account...'
                : accountType === 'CONTRACTOR'
                  ? 'Submit Contractor Application'
                  : 'Register Citizen Account'}
            </button>
          </form>

          <div className="pt-4 border-t border-slate-200 text-xs text-slate-600 flex items-center justify-between">
            <span>Already have an account?</span>
            <Link
              to="/login"
              className="font-semibold text-[#142B49] hover:text-[#F59E0B]"
            >
              Sign In Instead
            </Link>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
