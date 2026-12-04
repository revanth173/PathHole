import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  Gavel,
  MapPin,
  XCircle,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ConfirmationModal } from '../../components/ConfirmationModal';
import { SafeImage } from '../../components/SafeImage';
import { StatusBadge } from '../../components/StatusBadge';
import { useApp } from '../../context/AppContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { complaintService } from '../../services/complaintService';
import { SeverityLevel } from '../../types';
import { formatCoords, formatDate, formatINR } from '../../utils/formatters';

export function ComplaintVerificationPage() {
  const { id } = useParams<{ id?: string }>();
  const { complaints, currentUser, refreshData, showToast } = useApp();
  const navigate = useNavigate();

  const queue = complaints.filter((c) =>
    ['PENDING_VERIFICATION', 'VERIFIED'].includes(c.status)
  );
  const selected =
    (id && complaints.find((c) => c.id === id)) || queue[0] || null;

  const [severity, setSeverity] = useState<SeverityLevel>('High');
  const [estimatedCost, setEstimatedCost] = useState('55000');
  const [deadline, setDeadline] = useState('2026-12-20');
  const [openImmediately, setOpenImmediately] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [escalateModalOpen, setEscalateModalOpen] = useState(false);

  useEffect(() => {
    if (selected) {
      setSeverity(selected.verifiedSeverity || selected.reportedSeverity);
      setEstimatedCost(
        String(
          selected.estimatedCostINR || selected.aiSuggestedCostINR || 55000
        )
      );
      setDeadline(selected.biddingDeadline || '2026-12-20');
      setError(null);
    }
  }, [selected?.id]);

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !selected) return;

    const costNum = Number(estimatedCost);
    if (!costNum || costNum < 1000) {
      setError('Enter a valid repair cost estimate in INR (minimum ₹1,000).');
      return;
    }
    if (openImmediately && !deadline) {
      setError('Select a contractor quotation submission deadline.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await complaintService.verifyAndEstimate(currentUser, selected.id, {
        verifiedSeverity: severity,
        estimatedCostINR: costNum,
        biddingDeadline: deadline,
        openBiddingImmediately: openImmediately,
      });
      await refreshData();
      showToast(
        openImmediately
          ? `${selected.id} verified and opened for contractor bidding.`
          : `${selected.id} verified and budget recorded.`
      );
      if (openImmediately) {
        navigate(`/authority/bidding/${selected.id}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenBidding = async () => {
    if (!currentUser || !selected) return;
    await complaintService.openBiddingForVerified(
      currentUser,
      selected.id,
      deadline
    );
    await refreshData();
    showToast(`Bidding opened for ${selected.id}.`);
    navigate(`/authority/bidding/${selected.id}`);
  };

  return (
    <DashboardLayout
      title="Complaint Verification & Cost Estimation"
      breadcrumb="ROADCARE / Authority / Verification"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Queue */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50">
            <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Awaiting Review ({queue.length})
            </h2>
          </div>
          {queue.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              All incoming complaints have been reviewed.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
              {queue.map((item) => {
                const isActive = selected?.id === item.id;
                return (
                  <Link
                    key={item.id}
                    to={`/authority/verify/${item.id}`}
                    className={`block p-4 transition-colors ${
                      isActive
                        ? 'bg-[#142B49]/6'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[#142B49] tabular-nums">
                        {item.id}
                      </span>
                      <StatusBadge status={item.status} compact />
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-slate-900 truncate">
                      {item.roadName}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {item.village} · {item.reportedSeverity} ·{' '}
                      {formatDate(item.createdAt)}
                    </p>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Detail & Verification Form */}
        <div className="lg:col-span-8">
          {!selected ? (
            <div className="bg-white border border-slate-200 rounded-lg p-10 text-center space-y-3">
              <p className="text-sm font-medium text-slate-700">
                No complaint selected for verification.
              </p>
              <Link
                to="/authority"
                className="inline-flex px-4 py-2 rounded-lg bg-[#142B49] text-white text-xs font-semibold"
              >
                Return to Authority Overview
              </Link>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="font-mono text-xs font-bold text-[#142B49] tabular-nums">
                    {selected.id}
                  </span>
                  <h2 className="text-xl font-bold text-slate-900 mt-0.5">
                    {selected.roadName}
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5 inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    {selected.village} ({selected.landmark}) ·{' '}
                    <span className="font-mono tabular-nums">
                      {formatCoords(
                        selected.coordinates.lat,
                        selected.coordinates.lng
                      )}
                    </span>
                  </p>
                </div>
                <StatusBadge status={selected.status} />
              </div>

              {selected.duplicateFlag && (
                <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                  <span>
                    System flagged this report as close to another active
                    complaint in {selected.village}. Verify before approving.
                  </span>
                </div>
              )}

              <p className="text-sm text-slate-700 leading-relaxed">
                {selected.description}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {selected.initialPhotos.map((src, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg overflow-hidden border border-slate-200 h-44 bg-slate-100"
                  >
                    <SafeImage
                      src={src}
                      alt={`Citizen evidence ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ))}
              </div>

              {selected.status === 'VERIFIED' ? (
                <div className="p-5 rounded-lg bg-sky-50 border border-sky-200 space-y-4">
                  <p className="text-sm font-semibold text-sky-950">
                    Complaint Verified — Ready to Open Contractor Bidding
                  </p>
                  <div className="flex flex-wrap items-end gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Quotation Submission Deadline
                      </label>
                      <input
                        type="date"
                        value={deadline}
                        onChange={(e) => setDeadline(e.target.value)}
                        className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm font-mono"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleOpenBidding}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#142B49] text-white text-xs font-semibold hover:bg-[#0F2138]"
                    >
                      <Gavel className="w-4 h-4" />
                      Open Contractor Bidding
                    </button>
                  </div>
                </div>
              ) : selected.status === 'PENDING_VERIFICATION' ? (
                <form
                  onSubmit={handleVerifySubmit}
                  className="pt-5 border-t border-slate-200 space-y-4"
                >
                  <h3 className="text-sm font-bold text-[#142B49]">
                    Verification Classification & Cost Estimate
                  </h3>

                  {selected.aiSuggestedCostINR && (
                    <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#142B49]">
                          <Calculator className="w-3.5 h-3.5 text-emerald-700" />
                          Photo-Estimated Preliminary Baseline:{' '}
                          <span className="font-mono tabular-nums">
                            {formatINR(selected.aiSuggestedCostINR)}
                          </span>
                          {selected.aiEstimatedAreaSqM
                            ? ` (~${selected.aiEstimatedAreaSqM} sq. m)`
                            : ''}
                        </span>
                        {Number(estimatedCost) !==
                          selected.aiSuggestedCostINR && (
                          <button
                            type="button"
                            onClick={() =>
                              setEstimatedCost(
                                String(selected.aiSuggestedCostINR)
                              )
                            }
                            className="font-semibold text-[#142B49] underline hover:text-[#F59E0B]"
                          >
                            Reset to Photo Estimate
                          </button>
                        )}
                      </div>
                      {selected.aiRecommendedMethod && (
                        <p className="text-slate-600">
                          Suggested Method: {selected.aiRecommendedMethod}
                        </p>
                      )}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-2">
                      Verified Severity Classification
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(
                        ['Low', 'Medium', 'High', 'Critical'] as SeverityLevel[]
                      ).map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setSeverity(lvl)}
                          className={`py-2 px-3 rounded-md border text-xs font-semibold transition-colors ${
                            severity === lvl
                              ? 'bg-[#142B49] text-white border-[#142B49]'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {lvl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Estimated Repair Cost (INR ₹)
                      </label>
                      <input
                        type="number"
                        min="1000"
                        step="500"
                        value={estimatedCost}
                        onChange={(e) => setEstimatedCost(e.target.value)}
                        className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm font-mono tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Quotation Submission Deadline
                      </label>
                      <input
                        type="date"
                        value={deadline}
                        onChange={(e) => setDeadline(e.target.value)}
                        className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm font-mono"
                      />
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={openImmediately}
                      onChange={(e) => setOpenImmediately(e.target.checked)}
                      className="rounded border-slate-300"
                    />
                    Open contractor quotation bidding immediately after approval
                  </label>

                  {error && (
                    <p className="text-xs text-red-600 font-medium">{error}</p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setRejectModalOpen(true)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-200 bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100"
                      >
                        <XCircle className="w-4 h-4" />
                        Reject Complaint
                      </button>
                      <button
                        type="button"
                        onClick={() => setEscalateModalOpen(true)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 text-xs font-semibold hover:bg-amber-100"
                      >
                        <AlertTriangle className="w-4 h-4" />
                        Escalate to District PWD
                      </button>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#142B49] text-white text-xs font-semibold hover:bg-[#0F2138] disabled:opacity-60"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {submitting
                        ? 'Saving...'
                        : openImmediately
                          ? 'Verify & Open Bidding'
                          : 'Approve & Save Estimate'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600">
                  This complaint is already in status{' '}
                  <strong>{selected.status}</strong>.{' '}
                  <Link
                    to={`/complaints/${selected.id}`}
                    className="font-semibold text-[#142B49] underline"
                  >
                    View full timeline
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <ConfirmationModal
        open={rejectModalOpen}
        title={`Reject Complaint ${selected?.id || ''}`}
        description="Rejecting closes this complaint and notifies the submitting citizen. Enter a clear verification reason."
        confirmLabel="Confirm Rejection"
        tone="danger"
        requireReason
        reasonLabel="Reason for Rejection *"
        reasonPlaceholder="e.g. Duplicate report, private driveway, or no surface damage observed at site..."
        onCancel={() => setRejectModalOpen(false)}
        onConfirm={async (reason) => {
          if (!currentUser || !selected || !reason) return;
          await complaintService.rejectComplaint(
            currentUser,
            selected.id,
            reason
          );
          setRejectModalOpen(false);
          await refreshData();
          showToast(`Complaint ${selected.id} rejected.`, 'info');
        }}
      />

      <ConfirmationModal
        open={escalateModalOpen}
        title={`Escalate ${selected?.id || ''} to Higher Authority`}
        description="Use escalation when structural washout, highway jurisdiction, or repair cost exceeds Gram Panchayat ceiling."
        confirmLabel="Escalate to District PWD"
        tone="amber"
        requireReason
        reasonLabel="Escalation Justification *"
        reasonPlaceholder="e.g. Culvert failure exceeds ₹2,00,000 Panchayat budget ceiling; requires District PWD Engineering Division."
        onCancel={() => setEscalateModalOpen(false)}
        onConfirm={async (reason) => {
          if (!currentUser || !selected || !reason) return;
          await complaintService.escalateComplaint(
            currentUser,
            selected.id,
            'District Executive Engineer (PWD Wardha)',
            reason
          );
          setEscalateModalOpen(false);
          await refreshData();
          showToast(`${selected.id} escalated to District PWD.`, 'info');
        }}
      />
    </DashboardLayout>
  );
}
