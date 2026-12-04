import React, { useState } from 'react';
import {
  Award,
  CheckCircle2,
  ClipboardList,
  Gavel,
  MapPin,
  Star,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { DashboardCards } from '../../components/DashboardCards';
import { SafeImage } from '../../components/SafeImage';
import { StatusBadge } from '../../components/StatusBadge';
import { useApp } from '../../context/AppContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { quotationService } from '../../services/quotationService';
import { Complaint } from '../../types';
import { formatCoords, formatDate, formatINR } from '../../utils/formatters';

export function ContractorDashboard() {
  const { currentUser, complaints, quotations, refreshData, showToast } =
    useApp();

  const [tab, setTab] = useState<'OPEN' | 'QUOTES' | 'AWARDED' | 'FEEDBACK'>(
    'OPEN'
  );
  const [biddingProject, setBiddingProject] = useState<Complaint | null>(null);
  const [amountINR, setAmountINR] = useState('');
  const [estimatedDays, setEstimatedDays] = useState('5');
  const [warrantyMonths, setWarrantyMonths] = useState('12');
  const [methodologyNotes, setMethodologyNotes] = useState('');
  const [bidError, setBidError] = useState<string | null>(null);
  const [submittingBid, setSubmittingBid] = useState(false);

  if (!currentUser) return null;

  const openProjects = complaints.filter((c) => c.status === 'BIDDING_OPEN');
  const myQuotes = quotations.filter((q) => q.contractorId === currentUser.id);
  const myAwarded = complaints.filter(
    (c) => c.assignedContractorId === currentUser.id
  );
  const myCompleted = myAwarded.filter((c) => c.status === 'COMPLETED');
  const myRated = myCompleted.filter((c) => c.feedback);

  const openQuoteModal = (c: Complaint) => {
    setBiddingProject(c);
    setAmountINR(String(c.estimatedCostINR ? Math.round(c.estimatedCostINR * 0.95) : 45000));
    setEstimatedDays('5');
    setWarrantyMonths('12');
    setMethodologyNotes('');
    setBidError(null);
  };

  const handleBidSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!biddingProject) return;
    setBidError(null);

    const amt = Number(amountINR);
    const days = Number(estimatedDays);
    if (!amt || amt < 1000) {
      setBidError('Enter a valid quotation amount in INR.');
      return;
    }
    if (!days || days < 1) {
      setBidError('Enter estimated completion time in days.');
      return;
    }
    if (methodologyNotes.trim().length < 10) {
      setBidError('Describe your repair materials and methodology.');
      return;
    }

    setSubmittingBid(true);
    try {
      await quotationService.submitQuotation(currentUser, {
        complaintId: biddingProject.id,
        amountINR: amt,
        estimatedDays: days,
        warrantyMonths: Number(warrantyMonths) || 12,
        methodologyNotes,
      });
      await refreshData();
      setBiddingProject(null);
      showToast(`Quotation submitted for ${biddingProject.id}.`);
      setTab('QUOTES');
    } catch (err) {
      setBidError(
        err instanceof Error ? err.message : 'Unable to submit quotation.'
      );
    } finally {
      setSubmittingBid(false);
    }
  };

  return (
    <DashboardLayout
      title="Contractor Operations Hub"
      breadcrumb="ROADCARE / Contractor Workspace"
      action={
        <Link
          to="/contractor/repairs"
          className="px-3.5 py-2 rounded-lg bg-[#142B49] text-white text-xs font-semibold hover:bg-[#0F2138] whitespace-nowrap"
        >
          Manage Active Repairs
        </Link>
      }
    >
      {currentUser.status !== 'ACTIVE' && (
        <div className="bg-amber-50 border border-amber-300 rounded-lg p-4 text-sm text-amber-950">
          <p className="font-semibold">
            Account Verification Pending Administrator Approval
          </p>
          <p className="text-xs mt-1 text-amber-900">
            Your PWD license ({currentUser.firmDetails?.licenseNumber}) is under
            review. You can browse open projects now, and bidding unlocks once an
            Admin activates your account.
          </p>
        </div>
      )}

      <DashboardCards
        items={[
          {
            label: 'Available Open Tenders',
            value: openProjects.length,
            detail: 'Verified roads seeking bids',
            icon: Gavel,
            tone: 'navy',
          },
          {
            label: 'Quotations Submitted',
            value: myQuotes.length,
            detail: `${myQuotes.filter((q) => q.status === 'SELECTED').length} awarded`,
            icon: ClipboardList,
            tone: 'amber',
          },
          {
            label: 'Awarded & Active Works',
            value: myAwarded.filter((c) => c.status !== 'COMPLETED').length,
            detail: 'Assigned or in progress',
            icon: Award,
            tone: 'slate',
          },
          {
            label: 'Completed & Avg. Rating',
            value: `${myCompleted.length} · ${
              currentUser.firmDetails?.averageRating
                ? `${currentUser.firmDetails.averageRating}/5`
                : 'New'
            }`,
            detail: `${myRated.length} citizen reviews`,
            icon: CheckCircle2,
            tone: 'green',
          },
        ]}
      />

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
        {[
          { id: 'OPEN', label: `Open Projects (${openProjects.length})` },
          { id: 'QUOTES', label: `My Quotations (${myQuotes.length})` },
          { id: 'AWARDED', label: `Awarded Projects (${myAwarded.length})` },
          { id: 'FEEDBACK', label: `Performance & Feedback (${myRated.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === t.id
                ? 'bg-white text-[#142B49] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Open Projects */}
      {tab === 'OPEN' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {openProjects.length === 0 ? (
            <div className="lg:col-span-2 bg-white border border-slate-200 rounded-lg p-10 text-center text-sm text-slate-500">
              No verified repair tenders are currently open for bidding.
            </div>
          ) : (
            openProjects.map((c) => {
              const existingQuote = myQuotes.find(
                (q) => q.complaintId === c.id
              );
              return (
                <div
                  key={c.id}
                  className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="h-44 bg-slate-100 relative">
                      <SafeImage
                        src={c.initialPhotos[0]}
                        alt={c.roadName}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-3 left-3">
                        <StatusBadge status={c.status} compact />
                      </div>
                    </div>
                    <div className="p-5 space-y-3">
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span className="font-mono font-bold text-[#142B49] tabular-nums">
                          {c.id}
                        </span>
                        <span className="font-mono tabular-nums">
                          Deadline: {c.biddingDeadline || 'Open'}
                        </span>
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-slate-900">
                          {c.roadName}
                        </h3>
                        <p className="text-xs text-slate-600 mt-0.5">
                          {c.village} · {c.landmark} ·{' '}
                          {c.verifiedSeverity || c.reportedSeverity} Severity
                        </p>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {c.description}
                      </p>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
                        <span className="inline-flex items-center gap-1 font-mono text-slate-500 tabular-nums">
                          <MapPin className="w-3.5 h-3.5" />
                          {formatCoords(c.coordinates.lat, c.coordinates.lng)}
                        </span>
                        <span className="font-mono font-semibold text-slate-900 tabular-nums">
                          Est. Budget: {formatINR(c.estimatedCostINR)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
                    <Link
                      to={`/complaints/${c.id}`}
                      className="text-xs font-semibold text-slate-700 hover:text-[#142B49]"
                    >
                      Inspect Full Brief
                    </Link>

                    {existingQuote ? (
                      <span className="text-xs font-semibold text-emerald-700 font-mono tabular-nums">
                        Quoted {formatINR(existingQuote.amountINR)} (
                        {existingQuote.status})
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={currentUser.status !== 'ACTIVE'}
                        onClick={() => openQuoteModal(c)}
                        className="px-3.5 py-2 rounded-lg bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 text-xs font-semibold disabled:opacity-50 transition-colors"
                      >
                        Submit Quotation
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Tab 2: My Quotations */}
      {tab === 'QUOTES' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          {myQuotes.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              You have not submitted any quotations yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Complaint ID</th>
                    <th className="py-3 px-4">Project Road</th>
                    <th className="py-3 px-4 text-right">Quoted Amount</th>
                    <th className="py-3 px-4 text-right">Est. Days</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Submitted</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {myQuotes.map((q) => {
                    const comp = complaints.find((c) => c.id === q.complaintId);
                    return (
                      <tr key={q.id} className="hover:bg-slate-50">
                        <td className="py-3 px-4 font-mono text-xs font-semibold text-[#142B49] tabular-nums">
                          <Link
                            to={`/complaints/${q.complaintId}`}
                            className="hover:underline"
                          >
                            {q.complaintId}
                          </Link>
                        </td>
                        <td className="py-3 px-4 text-slate-900 font-medium">
                          {comp?.roadName || 'Road Project'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold">
                          {formatINR(q.amountINR)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          {q.estimatedDays} days
                        </td>
                        <td className="py-3 px-4 text-xs font-semibold">
                          {q.status === 'SELECTED' ? (
                            <span className="text-emerald-700">Selected / Awarded</span>
                          ) : q.status === 'NOT_SELECTED' ? (
                            <span className="text-slate-500">Not Selected</span>
                          ) : (
                            <span className="text-indigo-700">Pending Review</span>
                          )}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums">
                          {formatDate(q.submittedAt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Awarded Projects */}
      {tab === 'AWARDED' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          {myAwarded.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No projects awarded to your firm yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {myAwarded.map((c) => (
                <div
                  key={c.id}
                  className="p-5 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-50/70"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs font-bold text-[#142B49] tabular-nums">
                        {c.id}
                      </span>
                      <StatusBadge status={c.status} compact />
                    </div>
                    <h3 className="text-base font-semibold text-slate-900">
                      {c.roadName}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {c.village} · Contract Value:{' '}
                      <span className="font-mono font-semibold text-slate-800 tabular-nums">
                        {formatINR(c.awardedAmountINR)}
                      </span>
                    </p>
                    {c.reopenReason && (
                      <p className="text-xs text-orange-800 bg-orange-50 border border-orange-200 rounded px-2.5 py-1.5 mt-1">
                        Reopened: {c.reopenReason}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      to={`/complaints/${c.id}`}
                      className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Details
                    </Link>
                    {c.status !== 'COMPLETED' && (
                      <Link
                        to={`/contractor/repairs/${c.id}`}
                        className="px-3.5 py-2 rounded-lg bg-[#142B49] text-white text-xs font-semibold hover:bg-[#0F2138]"
                      >
                        Upload Progress / Complete
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Performance & Public Feedback */}
      {tab === 'FEEDBACK' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {currentUser.firmDetails?.companyName || currentUser.name}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                License: {currentUser.firmDetails?.licenseNumber} ·{' '}
                {currentUser.firmDetails?.specialization}
              </p>
            </div>
            <div className="flex items-center gap-6 text-sm">
              <div>
                <p className="text-xs text-slate-500">Completed Jobs</p>
                <p className="font-mono font-bold text-lg text-[#142B49] tabular-nums">
                  {currentUser.firmDetails?.completedProjectsCount ||
                    myCompleted.length}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Public Rating</p>
                <p className="font-mono font-bold text-lg text-amber-700 tabular-nums inline-flex items-center gap-1">
                  <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                  {currentUser.firmDetails?.averageRating || '—'}
                </p>
              </div>
            </div>
          </div>

          {myRated.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-sm text-slate-500">
              No citizen reviews received on completed works yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myRated.map((c) => (
                <div
                  key={c.id}
                  className="bg-white border border-slate-200 rounded-lg p-5 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold text-[#142B49] tabular-nums">
                      {c.id} · {c.roadName}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono font-bold text-amber-700 tabular-nums">
                      <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                      {c.feedback?.rating}/5
                    </span>
                  </div>
                  <p className="text-sm text-slate-700">{c.feedback?.comment}</p>
                  <p className="text-xs text-slate-500">
                    — {c.feedback?.citizenName} ·{' '}
                    {formatDate(c.feedback?.submittedAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Submit Quotation Modal */}
      {biddingProject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleBidSubmit}
            className="bg-white border border-slate-200 rounded-lg max-w-lg w-full p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-mono text-xs font-bold text-[#142B49] tabular-nums">
                  {biddingProject.id}
                </p>
                <h3 className="text-base font-bold text-slate-900">
                  Submit Repair Quotation — {biddingProject.roadName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setBiddingProject(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-md bg-slate-50 border border-slate-200 text-xs text-slate-600 flex justify-between">
              <span>Authority Budget Estimate:</span>
              <strong className="font-mono tabular-nums text-slate-900">
                {formatINR(biddingProject.estimatedCostINR)}
              </strong>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Quote Amount (₹) *
                </label>
                <input
                  type="number"
                  min="1000"
                  value={amountINR}
                  onChange={(e) => setAmountINR(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Duration (Days) *
                </label>
                <input
                  type="number"
                  min="1"
                  max="90"
                  value={estimatedDays}
                  onChange={(e) => setEstimatedDays(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Warranty (Months)
                </label>
                <input
                  type="number"
                  min="3"
                  max="36"
                  value={warrantyMonths}
                  onChange={(e) => setWarrantyMonths(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-mono tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Repair Methodology & Material Specification *
              </label>
              <textarea
                rows={3}
                value={methodologyNotes}
                onChange={(e) => setMethodologyNotes(e.target.value)}
                placeholder="Specify sub-base excavation, bitumen grade, compaction roller tonnage, and edge sealing..."
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
              />
            </div>

            {bidError && (
              <p className="text-xs text-red-600 font-medium">{bidError}</p>
            )}

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setBiddingProject(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingBid}
                className="px-4 py-2 rounded-lg bg-[#142B49] text-white text-xs font-semibold hover:bg-[#0F2138] disabled:opacity-60"
              >
                {submittingBid ? 'Submitting...' : 'Submit Sealed Quotation'}
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}
