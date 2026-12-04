import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  HardHat,
  Search,
  ShieldCheck,
  Star,
  Users,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { ComplaintCard } from '../../components/ComplaintCard';
import { SafeImage } from '../../components/SafeImage';
import { useApp } from '../../context/AppContext';
import { GENERATED_IMAGES } from '../../data/seedData';
import { PublicLayout } from '../../layouts/PublicLayout';
import { formatINR } from '../../utils/formatters';

export function LandingPage() {
  const { complaints, currentUser } = useApp();
  const navigate = useNavigate();
  const [trackId, setTrackId] = useState('');
  const [trackError, setTrackError] = useState<string | null>(null);

  const completedComplaints = complaints.filter((c) => c.status === 'COMPLETED');
  const activeRepairs = complaints.filter((c) =>
    ['BIDDING_OPEN', 'CONTRACTOR_ASSIGNED', 'WORK_IN_PROGRESS', 'PENDING_FINAL_INSPECTION'].includes(
      c.status
    )
  );
  const rated = completedComplaints.filter((c) => c.feedback);
  const avgRating =
    rated.length > 0
      ? (
          rated.reduce((sum, c) => sum + (c.feedback?.rating || 0), 0) /
          rated.length
        ).toFixed(1)
      : '4.8';

  const totalCommittedSpend = complaints.reduce(
    (sum, c) => sum + (c.awardedAmountINR ?? c.estimatedCostINR ?? 0),
    0
  );

  const handleTrackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = trackId.trim();
    if (!cleaned) {
      setTrackError('Enter a Complaint ID such as RC-2026-1034.');
      return;
    }
    setTrackError(null);
    navigate(`/complaints/${encodeURIComponent(cleaned)}`);
  };

  const reportHref =
    currentUser?.role === 'CITIZEN' ? '/citizen/report' : '/login';

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-between space-y-8">
              <div className="space-y-5">
                <p className="text-xs font-semibold tracking-wider uppercase text-[#142B49]">
                  Gram Panchayat Road Governance Portal
                </p>
                <h1 className="font-display text-[clamp(2.25rem,4vw,3.5rem)] font-bold tracking-tight text-[#142B49] leading-[1.1] text-balance">
                  Better Roads Start With One Report.
                </h1>
                <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
                  ROADCARE connects citizens, Panchayat authorities, verified
                  contractors, and district administrators in a single transparent
                  workflow—tracking every pothole from GPS report and sealed
                  quotation to verified completion.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    to={reportHref}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 text-sm font-semibold transition-colors whitespace-nowrap"
                  >
                    <span>Report a Pothole</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/transparency"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[#142B49] text-sm font-semibold transition-colors whitespace-nowrap"
                  >
                    <span>Public Transparency Ledger</span>
                  </Link>
                </div>
              </div>

              {/* Quick Complaint ID Tracker */}
              <form
                onSubmit={handleTrackSubmit}
                className="p-4 rounded-lg bg-[#F5F7FA] border border-slate-200 space-y-2"
              >
                <label
                  htmlFor="hero-track-id"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Track an Existing Complaint by ID
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="hero-track-id"
                      type="text"
                      value={trackId}
                      onChange={(e) => setTrackId(e.target.value)}
                      placeholder="e.g. RC-2026-1034 or RC-2026-1036"
                      className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-200 rounded-lg text-sm font-mono text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#142B49]/20 focus:border-[#142B49]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2.5 rounded-lg bg-[#142B49] text-white text-sm font-semibold hover:bg-[#0F2138] transition-colors whitespace-nowrap shrink-0"
                  >
                    Track Complaint
                  </button>
                </div>
                {trackError && (
                  <p className="text-xs text-red-600 font-medium">{trackError}</p>
                )}
              </form>
            </div>

            <div className="lg:col-span-5">
              <div className="h-72 lg:h-full min-h-[320px] rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                <SafeImage
                  src={GENERATED_IMAGES.heroRoad}
                  alt="Panchayat civil engineers inspecting newly paved village asphalt road"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* 4-Column Public Repair Statistics Strip */}
          <div className="mt-12 pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Total Reports Logged
              </p>
              <p className="mt-1 text-2xl sm:text-3xl font-bold text-[#142B49] font-mono tabular-nums">
                {complaints.length}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Across 6 Panchayat corridors
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">
                Verified Completed Repairs
              </p>
              <p className="mt-1 text-2xl sm:text-3xl font-bold text-emerald-700 font-mono tabular-nums">
                {completedComplaints.length}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                With before & after photo proof
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">
                Active Tenders & Works
              </p>
              <p className="mt-1 text-2xl sm:text-3xl font-bold text-amber-700 font-mono tabular-nums">
                {activeRepairs.length}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                In bidding or repair execution
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">
                Approved Repair Outlay
              </p>
              <p className="mt-1 text-2xl sm:text-3xl font-bold text-slate-900 font-mono tabular-nums">
                {formatINR(totalCommittedSpend)}
              </p>
              <p className="mt-1 text-xs text-slate-500 inline-flex items-center gap-1">
                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                Avg citizen score {avgRating}/5
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="max-w-[1280px] mx-auto px-4 sm:px-6 py-16">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#142B49] tracking-tight">
            Twelve-Step Accountable Repair Lifecycle
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-600">
            Every road repair follows a documented chain of custody so citizens
            and officials can verify budgets, contractor bids, and field work.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              step: '01. Citizen Submission',
              desc: 'Residents upload pothole photographs, capture GPS or manual coordinates, and receive a unique tracking ID.',
            },
            {
              step: '02. Panchayat Verification',
              desc: 'Authorized Panchayat officers validate genuine hazards, classify severity, estimate cost, and open contractor bidding.',
            },
            {
              step: '03. Competitive Bidding & Execution',
              desc: 'Verified contractors submit sealed cost and timeline quotes. Selected firms upload before, WIP, and final work photos.',
            },
            {
              step: '04. Inspection & Public Audit',
              desc: 'Authorities inspect completion evidence, publish verified repairs, and citizens submit quality ratings or escalate defects.',
            },
          ].map((item) => (
            <div
              key={item.step}
              className="bg-white border border-slate-200 rounded-lg p-6 space-y-2.5"
            >
              <h3 className="text-base font-semibold text-[#142B49]">
                {item.step}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Four Stakeholder Roles */}
      <section
        id="stakeholders"
        className="bg-white border-y border-slate-200 py-16"
      >
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#142B49] tracking-tight">
                Four Role-Specific Governance Workspaces
              </h2>
              <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-2xl">
                Strict role permissions ensure citizens, Panchayat officials,
                contractors, and administrators see the exact tools they need.
              </p>
            </div>
            <Link
              to="/login"
              className="text-sm font-semibold text-[#142B49] hover:text-[#F59E0B] inline-flex items-center gap-1"
            >
              <span>Explore Demo Accounts</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                title: 'Citizens',
                icon: Users,
                points: [
                  'Report potholes with photos & GPS',
                  'Track live 12-step repair status',
                  'Rate completed road quality',
                ],
                cta: 'Citizen Sign In',
              },
              {
                title: 'Panchayat Authority',
                icon: Building2,
                points: [
                  'Verify reports & estimate costs',
                  'Compare bids & award contractors',
                  'Inspect work, reopen, or escalate',
                ],
                cta: 'Authority Sign In',
              },
              {
                title: 'Verified Contractors',
                icon: HardHat,
                points: [
                  'Browse open Panchayat tenders',
                  'Submit priced timeline quotations',
                  'Log before, WIP & final photos',
                ],
                cta: 'Contractor Sign In',
              },
              {
                title: 'Administrators',
                icon: ShieldCheck,
                points: [
                  'Verify authority & vendor accounts',
                  'Flag duplicates & audit activity logs',
                  'Intervene on escalated failures',
                ],
                cta: 'Admin Sign In',
              },
            ].map((role) => {
              const Icon = role.icon;
              return (
                <div
                  key={role.title}
                  className="bg-[#F5F7FA] border border-slate-200 rounded-lg p-6 flex flex-col justify-between space-y-5"
                >
                  <div className="space-y-3">
                    <div className="w-10 h-10 rounded-lg bg-[#142B49] text-white flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-bold text-slate-900">
                      {role.title}
                    </h3>
                    <ul className="space-y-2 text-sm text-slate-600">
                      {role.points.map((pt) => (
                        <li key={pt} className="flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Link
                    to="/login"
                    className="inline-flex items-center justify-between px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-[#142B49] hover:border-[#142B49] transition-colors"
                  >
                    <span>{role.cta}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Recent Completed & Active Updates */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 py-16 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#142B49] tracking-tight">
              Recent Road Repair Updates
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Live verified outcomes and active Panchayat repair works open for
              public review.
            </p>
          </div>
          <Link
            to="/transparency"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#142B49] text-white text-xs font-semibold hover:bg-[#0F2138] transition-colors"
          >
            <span>View Full Public Ledger</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {complaints.slice(0, 3).map((c) => (
            <ComplaintCard key={c.id} complaint={c} />
          ))}
        </div>
      </section>
    </PublicLayout>
  );
}
