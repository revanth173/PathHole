import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Complaint } from '../types';
import { formatDate, formatINR } from '../utils/formatters';
import { SEVERITY_META } from '../utils/statusConfig';
import { StatusBadge } from './StatusBadge';

interface ComplaintTableProps {
  complaints: Complaint[];
  emptyMessage?: string;
  emptyActionLabel?: string;
  emptyActionTo?: string;
  getActionLink?: (complaint: Complaint) => { label: string; to: string };
}

export function ComplaintTable({
  complaints,
  emptyMessage = 'No complaints match your current filter criteria.',
  emptyActionLabel,
  emptyActionTo,
  getActionLink,
}: ComplaintTableProps) {
  if (complaints.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
        <p className="text-sm text-slate-600">{emptyMessage}</p>
        {emptyActionLabel && emptyActionTo && (
          <Link
            to={emptyActionTo}
            className="mt-4 inline-flex items-center px-4 py-2 rounded-lg bg-[#142B49] text-white text-sm font-medium hover:bg-[#0F2138] transition-colors"
          >
            {emptyActionLabel}
          </Link>
        )}
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <th className="py-3 px-4 whitespace-nowrap">Complaint ID</th>
              <th className="py-3 px-4">Road & Village</th>
              <th className="py-3 px-4 whitespace-nowrap">Severity</th>
              <th className="py-3 px-4 whitespace-nowrap">Status</th>
              <th className="py-3 px-4 text-right whitespace-nowrap">Est. / Award</th>
              <th className="py-3 px-4 whitespace-nowrap">Reported</th>
              <th className="py-3 px-4 text-right whitespace-nowrap">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {complaints.map((c) => {
              const severity = c.verifiedSeverity || c.reportedSeverity;
              const link = getActionLink
                ? getActionLink(c)
                : { label: 'Inspect', to: `/complaints/${c.id}` };

              return (
                <tr
                  key={c.id}
                  className="hover:bg-slate-50/80 transition-colors"
                >
                  <td className="py-3 px-4 font-mono text-xs font-semibold text-[#142B49] tabular-nums whitespace-nowrap">
                    {c.id}
                    {c.duplicateFlag && (
                      <span className="ml-2 text-[11px] font-sans font-medium text-rose-700">
                        · Duplicate
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 min-w-[220px]">
                    <div className="font-medium text-slate-900">{c.roadName}</div>
                    <div className="text-xs text-slate-500">
                      {c.village} · {c.landmark}
                    </div>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span
                      className={`text-xs font-semibold ${SEVERITY_META[severity].colorClass}`}
                    >
                      {severity}
                    </span>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs text-slate-800 tabular-nums whitespace-nowrap">
                    {formatINR(c.awardedAmountINR ?? c.estimatedCostINR)}
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                    {formatDate(c.createdAt)}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <Link
                      to={link.to}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-slate-200 text-xs font-medium text-[#142B49] hover:bg-[#142B49] hover:text-white hover:border-[#142B49] transition-colors whitespace-nowrap"
                    >
                      <span>{link.label}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
