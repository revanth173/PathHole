import { useState } from 'react';
import { Calendar, Gavel } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ConfirmationModal } from '../../components/ConfirmationModal';
import { QuotationComparison } from '../../components/QuotationComparison';
import { StatusBadge } from '../../components/StatusBadge';
import { useApp } from '../../context/AppContext';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { complaintService } from '../../services/complaintService';
import { Quotation } from '../../types';
import { formatINR } from '../../utils/formatters';

export function ContractorBiddingPage() {
  const { id } = useParams<{ id?: string }>();
  const { complaints, quotations, currentUser, refreshData, showToast } =
    useApp();
  const navigate = useNavigate();

  const openTenders = complaints.filter((c) => c.status === 'BIDDING_OPEN');
  const selectedComplaint =
    (id && complaints.find((c) => c.id === id)) || openTenders[0] || null;

  const [pendingAward, setPendingAward] = useState<Quotation | null>(null);

  const relatedQuotations = selectedComplaint
    ? quotations
        .filter((q) => q.complaintId === selectedComplaint.id)
        .sort((a, b) => a.amountINR - b.amountINR)
    : [];

  const handleConfirmAward = async () => {
    if (!currentUser || !selectedComplaint || !pendingAward) return;
    await complaintService.awardContractor(
      currentUser,
      selectedComplaint.id,
      pendingAward.id
    );
    setPendingAward(null);
    await refreshData();
    showToast(
      `Contract awarded to ${pendingAward.contractorName} for ${selectedComplaint.id}.`
    );
    navigate(`/complaints/${selectedComplaint.id}`);
  };

  return (
    <DashboardLayout
      title="Contractor Bidding & Quotation Evaluation"
      breadcrumb="ROADCARE / Authority / Contractor Bidding"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50">
            <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Open Tenders ({openTenders.length})
            </h2>
          </div>

          {openTenders.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              No projects currently open for bidding. Verify pending complaints
              to open a tender.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {openTenders.map((c) => {
                const count = quotations.filter(
                  (q) => q.complaintId === c.id
                ).length;
                const active = selectedComplaint?.id === c.id;
                return (
                  <Link
                    key={c.id}
                    to={`/authority/bidding/${c.id}`}
                    className={`block p-4 transition-colors ${
                      active ? 'bg-[#142B49]/6' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[#142B49] tabular-nums">
                        {c.id}
                      </span>
                      <span className="text-xs font-semibold text-indigo-700 tabular-nums">
                        {count} {count === 1 ? 'quote' : 'quotes'}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-slate-900 truncate">
                      {c.roadName}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                      Est. {formatINR(c.estimatedCostINR)} · Due{' '}
                      {c.biddingDeadline || 'Open'}
                    </p>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-8 space-y-5">
          {!selectedComplaint ? (
            <div className="bg-white border border-slate-200 rounded-lg p-10 text-center space-y-3">
              <Gavel className="w-7 h-7 text-slate-400 mx-auto" />
              <p className="text-sm font-medium text-slate-700">
                Select an open repair tender to compare contractor quotations.
              </p>
              <Link
                to="/authority/verify"
                className="inline-flex px-4 py-2 rounded-lg bg-[#142B49] text-white text-xs font-semibold"
              >
                Open Verification Queue
              </Link>
            </div>
          ) : (
            <>
              <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#142B49] tabular-nums">
                      {selectedComplaint.id}
                    </span>
                    <StatusBadge status={selectedComplaint.status} compact />
                  </div>
                  <h2 className="text-lg font-bold text-slate-900 mt-1">
                    {selectedComplaint.roadName}
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {selectedComplaint.village} · {selectedComplaint.landmark}
                  </p>
                </div>

                <div className="text-right text-xs space-y-1">
                  <div className="text-slate-500">Authority Budget Estimate</div>
                  <div className="text-lg font-bold font-mono text-[#142B49] tabular-nums">
                    {formatINR(selectedComplaint.estimatedCostINR)}
                  </div>
                  {selectedComplaint.biddingDeadline && (
                    <div className="inline-flex items-center gap-1 text-slate-500 font-mono tabular-nums">
                      <Calendar className="w-3.5 h-3.5" />
                      Deadline: {selectedComplaint.biddingDeadline}
                    </div>
                  )}
                </div>
              </div>

              <QuotationComparison
                quotations={relatedQuotations}
                estimatedBudgetINR={selectedComplaint.estimatedCostINR}
                canSelect={selectedComplaint.status === 'BIDDING_OPEN'}
                onSelectQuotation={(q) => setPendingAward(q)}
              />
            </>
          )}
        </div>
      </div>

      <ConfirmationModal
        open={Boolean(pendingAward)}
        title="Confirm Contractor Assignment"
        description={
          pendingAward && selectedComplaint
            ? `Award repair contract ${selectedComplaint.id} (${selectedComplaint.roadName}) to ${pendingAward.contractorName} for ${formatINR(
                pendingAward.amountINR
              )} (${pendingAward.estimatedDays} days)? Competing quotations will be automatically closed.`
            : ''
        }
        confirmLabel="Award Contract"
        tone="navy"
        onCancel={() => setPendingAward(null)}
        onConfirm={handleConfirmAward}
      />
    </DashboardLayout>
  );
}
