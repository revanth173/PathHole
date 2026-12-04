import { Award, CheckCircle2, Clock, Star } from 'lucide-react';
import { Quotation } from '../types';
import { formatDate, formatINR } from '../utils/formatters';

interface QuotationComparisonProps {
  quotations: Quotation[];
  estimatedBudgetINR?: number;
  canSelect?: boolean;
  onSelectQuotation?: (quotation: Quotation) => void;
}

export function QuotationComparison({
  quotations,
  estimatedBudgetINR,
  canSelect = false,
  onSelectQuotation,
}: QuotationComparisonProps) {
  if (quotations.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-8 text-center">
        <p className="text-sm font-medium text-slate-700">
          No contractor quotations submitted yet.
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Verified contractors can submit bids before the tender deadline.
        </p>
      </div>
    );
  }

  const lowestAmount = Math.min(...quotations.map((q) => q.amountINR));
  const fastestDays = Math.min(...quotations.map((q) => q.estimatedDays));

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Contractor Quotation Comparison ({quotations.length})
          </h3>
          {estimatedBudgetINR ? (
            <p className="text-xs text-slate-500 mt-0.5">
              Authority Estimate:{' '}
              <span className="font-mono font-semibold text-slate-800 tabular-nums">
                {formatINR(estimatedBudgetINR)}
              </span>
            </p>
          ) : null}
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-600">
          <span>
            Lowest Bid:{' '}
            <strong className="font-mono tabular-nums text-emerald-700">
              {formatINR(lowestAmount)}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Fastest:{' '}
            <strong className="font-mono tabular-nums text-[#142B49]">
              {fastestDays} days
            </strong>
          </span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 text-xs font-semibold text-slate-600 bg-white">
              <th className="py-3 px-4">Contractor Firm</th>
              <th className="py-3 px-4 text-right">Quoted Amount</th>
              <th className="py-3 px-4 text-right">Est. Duration</th>
              <th className="py-3 px-4 text-right">Warranty</th>
              <th className="py-3 px-4">Methodology & Notes</th>
              <th className="py-3 px-4">Bid Status</th>
              {canSelect && <th className="py-3 px-4 text-right">Action</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {quotations.map((q) => {
              const isLowest = q.amountINR === lowestAmount;
              const isFastest = q.estimatedDays === fastestDays;
              const withinBudget =
                !estimatedBudgetINR || q.amountINR <= estimatedBudgetINR;

              return (
                <tr
                  key={q.id}
                  className={
                    q.status === 'SELECTED'
                      ? 'bg-emerald-50/50'
                      : 'hover:bg-slate-50/70'
                  }
                >
                  <td className="py-3.5 px-4 min-w-[200px]">
                    <div className="font-semibold text-slate-900">
                      {q.contractorName}
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                        <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                        {q.contractorRating > 0
                          ? q.contractorRating.toFixed(1)
                          : 'New'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {q.contractorCompletedJobs} completed jobs
                      </span>
                    </div>
                  </td>

                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="font-mono font-semibold text-slate-900 tabular-nums">
                      {formatINR(q.amountINR)}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {isLowest ? (
                        <span className="text-emerald-700 font-medium">
                          Lowest quote
                        </span>
                      ) : withinBudget ? (
                        'Within estimate'
                      ) : (
                        <span className="text-amber-700">Above estimate</span>
                      )}
                    </div>
                  </td>

                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <span className="inline-flex items-center gap-1 font-mono text-slate-800 tabular-nums">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {q.estimatedDays} days
                    </span>
                    {isFastest && (
                      <div className="text-[11px] text-[#142B49] font-medium">
                        Fastest timeline
                      </div>
                    )}
                  </td>

                  <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                    {q.warrantyMonths} mos
                  </td>

                  <td className="py-3.5 px-4 min-w-[240px] max-w-xs">
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {q.methodologyNotes}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-400 font-mono tabular-nums">
                      Submitted {formatDate(q.submittedAt)}
                    </p>
                  </td>

                  <td className="py-3.5 px-4 whitespace-nowrap">
                    {q.status === 'SELECTED' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-100 text-emerald-800 text-xs font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Awarded
                      </span>
                    ) : q.status === 'NOT_SELECTED' ? (
                      <span className="text-xs text-slate-500">Not Selected</span>
                    ) : (
                      <span className="text-xs font-medium text-indigo-700">
                        Under Review
                      </span>
                    )}
                  </td>

                  {canSelect && (
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      {q.status === 'PENDING' && onSelectQuotation ? (
                        <button
                          type="button"
                          onClick={() => onSelectQuotation(q)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#142B49] text-white text-xs font-medium hover:bg-[#0F2138] transition-colors"
                        >
                          <Award className="w-3.5 h-3.5" />
                          Select Contractor
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
