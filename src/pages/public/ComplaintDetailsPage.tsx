import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  MapPin,
  Star,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { ComplaintTimeline } from '../../components/ComplaintTimeline';
import { FeedbackForm } from '../../components/FeedbackForm';
import { ProgressTracker } from '../../components/ProgressTracker';
import { QuotationComparison } from '../../components/QuotationComparison';
import { SafeImage } from '../../components/SafeImage';
import { StatusBadge } from '../../components/StatusBadge';
import { useApp } from '../../context/AppContext';
import { PublicLayout } from '../../layouts/PublicLayout';
import { complaintService } from '../../services/complaintService';
import {
  formatCoords,
  formatDate,
  formatDateTime,
  formatINR,
} from '../../utils/formatters';
import { ROLE_HOME_ROUTES, SEVERITY_META } from '../../utils/statusConfig';

export function ComplaintDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { complaints, quotations, currentUser, refreshData, showToast } =
    useApp();

  const complaint = complaints.find(
    (c) => c.id.toLowerCase() === (id || '').toLowerCase()
  );

  if (!complaint) {
    return (
      <PublicLayout>
        <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
          <h1 className="font-display text-2xl font-bold text-[#142B49]">
            Complaint Not Found
          </h1>
          <p className="text-sm text-slate-600">
            No complaint record matched ID{' '}
            <span className="font-mono font-semibold">{id}</span>. Check the
            Complaint ID or browse the Public Transparency Dashboard.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              to="/transparency"
              className="px-4 py-2 rounded-lg bg-[#142B49] text-white text-sm font-medium"
            >
              Browse Public Ledger
            </Link>
            <Link
              to="/"
              className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-700"
            >
              Back Home
            </Link>
          </div>
        </div>
      </PublicLayout>
    );
  }

  const complaintQuotes = quotations
    .filter((q) => q.complaintId === complaint.id)
    .sort((a, b) => a.amountINR - b.amountINR);

  const effectiveSeverity =
    complaint.verifiedSeverity || complaint.reportedSeverity;

  const canCitizenRate =
    currentUser?.role === 'CITIZEN' &&
    complaint.status === 'COMPLETED' &&
    !complaint.feedback;

  const handleFeedbackSubmit = async (rating: number, comment: string) => {
    if (!currentUser) return;
    await complaintService.submitFeedback(
      currentUser,
      complaint.id,
      rating,
      comment
    );
    await refreshData();
    showToast('Thank you! Your rating has been published.');
  };

  return (
    <PublicLayout>
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to={
              currentUser ? ROLE_HOME_ROUTES[currentUser.role] : '/transparency'
            }
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#142B49]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>
              {currentUser ? 'Back to Workspace' : 'Back to Public Ledger'}
            </span>
          </Link>

          {/* Role-specific quick jump buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {(currentUser?.role === 'AUTHORITY' ||
              currentUser?.role === 'ADMIN') &&
              complaint.status === 'PENDING_VERIFICATION' && (
                <Link
                  to={`/authority/verify/${complaint.id}`}
                  className="px-3.5 py-2 rounded-lg bg-[#142B49] text-white text-xs font-semibold hover:bg-[#0F2138]"
                >
                  Open Verification Review
                </Link>
              )}

            {(currentUser?.role === 'AUTHORITY' ||
              currentUser?.role === 'ADMIN') &&
              complaint.status === 'BIDDING_OPEN' && (
                <Link
                  to={`/authority/bidding/${complaint.id}`}
                  className="px-3.5 py-2 rounded-lg bg-[#142B49] text-white text-xs font-semibold hover:bg-[#0F2138]"
                >
                  Evaluate Quotations ({complaintQuotes.length})
                </Link>
              )}

            {(currentUser?.role === 'AUTHORITY' ||
              currentUser?.role === 'ADMIN') &&
              complaint.status === 'PENDING_FINAL_INSPECTION' && (
                <Link
                  to={`/authority/repairs/${complaint.id}`}
                  className="px-3.5 py-2 rounded-lg bg-[#F59E0B] text-slate-950 text-xs font-semibold hover:bg-[#D97706]"
                >
                  Perform Final Inspection
                </Link>
              )}

            {currentUser?.role === 'CONTRACTOR' &&
              complaint.status === 'BIDDING_OPEN' && (
                <Link
                  to="/contractor"
                  className="px-3.5 py-2 rounded-lg bg-[#F59E0B] text-slate-950 text-xs font-semibold hover:bg-[#D97706]"
                >
                  Submit Tender Quotation
                </Link>
              )}

            {currentUser?.role === 'CONTRACTOR' &&
              complaint.assignedContractorId === currentUser.id &&
              ['CONTRACTOR_ASSIGNED', 'WORK_IN_PROGRESS', 'REOPENED'].includes(
                complaint.status
              ) && (
                <Link
                  to={`/contractor/repairs/${complaint.id}`}
                  className="px-3.5 py-2 rounded-lg bg-[#142B49] text-white text-xs font-semibold hover:bg-[#0F2138]"
                >
                  Update Repair Progress
                </Link>
              )}
          </div>
        </div>

        {/* Header Summary Card */}
        <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono text-sm font-bold text-[#142B49] tabular-nums">
                  {complaint.id}
                </span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span className="text-xs text-slate-500">
                  Reported {formatDateTime(complaint.createdAt)}
                </span>
              </div>
              <h1 className="font-display text-2xl font-bold text-slate-900">
                {complaint.roadName}
              </h1>
              <p className="text-sm text-slate-600">
                {complaint.village} ({complaint.panchayat}) ·{' '}
                {complaint.landmark}
              </p>
            </div>
            <StatusBadge status={complaint.status} />
          </div>

          <p className="text-sm text-slate-700 leading-relaxed">
            {complaint.description}
          </p>

          {/* Rejection / Escalation / Reopen Notices */}
          {complaint.rejectionReason && (
            <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-900">
              <p className="font-semibold text-xs uppercase tracking-wider">
                Authority Rejection Reason
              </p>
              <p className="mt-1">{complaint.rejectionReason}</p>
            </div>
          )}

          {complaint.escalationReason && (
            <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-900 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-rose-700" />
              <div>
                <p className="font-semibold text-xs uppercase tracking-wider">
                  Escalated to {complaint.escalatedTo}
                </p>
                <p className="mt-1">{complaint.escalationReason}</p>
              </div>
            </div>
          )}

          {complaint.reopenReason && (
            <div className="p-4 rounded-lg bg-orange-50 border border-orange-200 text-sm text-orange-950">
              <p className="font-semibold text-xs uppercase tracking-wider">
                Reopened for Quality Remediation
              </p>
              <p className="mt-1">{complaint.reopenReason}</p>
            </div>
          )}

          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-200 text-xs">
            <div>
              <dt className="text-slate-500">Severity</dt>
              <dd
                className={`mt-1 font-semibold text-sm ${SEVERITY_META[effectiveSeverity].colorClass}`}
              >
                {effectiveSeverity}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Location ({complaint.coordinates.source})</dt>
              <dd className="mt-1 font-mono tabular-nums text-slate-900 inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                {formatCoords(
                  complaint.coordinates.lat,
                  complaint.coordinates.lng
                )}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">
                {complaint.awardedAmountINR
                  ? 'Awarded Amount'
                  : complaint.estimatedCostINR
                    ? 'Approved Budget'
                    : complaint.aiSuggestedCostINR
                      ? 'Preliminary Photo Est.'
                      : 'Budget / Awarded'}
              </dt>
              <dd className="mt-1 font-mono font-semibold text-sm text-slate-900 tabular-nums">
                {formatINR(
                  complaint.awardedAmountINR ??
                    complaint.estimatedCostINR ??
                    complaint.aiSuggestedCostINR
                )}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Assigned Contractor</dt>
              <dd className="mt-1 font-medium text-slate-900">
                {complaint.assignedContractorName || 'Not assigned yet'}
              </dd>
            </div>
          </dl>

          {complaint.aiRecommendedMethod && (
            <p className="text-xs text-slate-600 pt-2 border-t border-slate-100">
              <span className="font-semibold text-slate-800">
                Preliminary Photo Engineering Note:
              </span>{' '}
              {complaint.aiRecommendedMethod}
              {complaint.aiEstimatedAreaSqM
                ? ` (Approx. ${complaint.aiEstimatedAreaSqM} sq. m damaged surface)`
                : ''}
            </p>
          )}
        </div>

        {/* Citizen Initial Evidence Photos */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <h2 className="text-base font-semibold text-slate-900">
            Initial Citizen Evidence Photographs
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {complaint.initialPhotos.map((src, idx) => (
              <div
                key={idx}
                className="rounded-lg overflow-hidden border border-slate-200 h-48 bg-slate-100"
              >
                <SafeImage
                  src={src}
                  alt={`Initial road damage photo ${idx + 1}`}
                  className="w-full h-full object-cover"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Photographic Repair Progress */}
        {(complaint.beforePhotos.length > 0 ||
          complaint.wipPhotos.length > 0 ||
          complaint.completedPhotos.length > 0 ||
          complaint.progressUpdates.length > 0) && (
          <ProgressTracker complaint={complaint} />
        )}

        {/* Completion Report Notes */}
        {complaint.completionReportNotes && (
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-2">
            <div className="flex items-center gap-2 text-emerald-700">
              <CheckCircle2 className="w-4 h-4" />
              <h3 className="text-sm font-semibold">
                Contractor Completion Report
              </h3>
            </div>
            <p className="text-sm text-slate-700">
              {complaint.completionReportNotes}
            </p>
            <p className="text-xs text-slate-500 font-mono tabular-nums">
              Submitted {formatDate(complaint.completionSubmittedAt)}
            </p>
          </div>
        )}

        {/* Quotations Section if any */}
        {complaintQuotes.length > 0 && (
          <QuotationComparison
            quotations={complaintQuotes}
            estimatedBudgetINR={complaint.estimatedCostINR}
          />
        )}

        {/* Citizen Feedback Section */}
        {complaint.feedback ? (
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-2">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-base font-semibold text-slate-900">
                Citizen Quality Feedback
              </h3>
              <span className="inline-flex items-center gap-1 text-sm font-mono font-bold text-amber-700 tabular-nums">
                <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                {complaint.feedback.rating} / 5
              </span>
            </div>
            <p className="text-sm text-slate-700">{complaint.feedback.comment}</p>
            <p className="text-xs text-slate-500">
              Submitted by {complaint.feedback.citizenName} on{' '}
              {formatDate(complaint.feedback.submittedAt)}
            </p>
          </div>
        ) : canCitizenRate ? (
          <FeedbackForm onSubmit={handleFeedbackSubmit} />
        ) : null}

        {/* Full Audit Timeline */}
        <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Workflow Audit Timeline
            </h2>
            <p className="text-xs text-slate-500">
              Immutable sequence of approvals, bids, repairs, and inspections
            </p>
          </div>
          <ComplaintTimeline events={complaint.timelineHistory} />
        </div>
      </div>
    </PublicLayout>
  );
}
