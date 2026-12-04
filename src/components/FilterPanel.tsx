import { RotateCcw } from 'lucide-react';
import { FilterState, SortOption } from '../hooks/useFilteredComplaints';
import { ComplaintStatus, SeverityLevel } from '../types';
import { ALL_STATUSES, COMPLAINT_STATUS_META } from '../utils/statusConfig';

interface FilterPanelProps {
  filters: FilterState;
  villages: string[];
  onChange: (next: FilterState) => void;
  onReset: () => void;
  allowedStatuses?: ComplaintStatus[];
}

export function FilterPanel({
  filters,
  villages,
  onChange,
  onReset,
  allowedStatuses = ALL_STATUSES,
}: FilterPanelProps) {
  const hasActive =
    filters.status !== 'ALL' ||
    filters.severity !== 'ALL' ||
    filters.village !== 'ALL' ||
    filters.sortBy !== 'NEWEST' ||
    filters.query !== '';

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <select
        aria-label="Filter by status"
        value={filters.status}
        onChange={(e) =>
          onChange({ ...filters, status: e.target.value as ComplaintStatus | 'ALL' })
        }
        className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#142B49]/20 focus:border-[#142B49]"
      >
        <option value="ALL">All Statuses</option>
        {allowedStatuses.map((st) => (
          <option key={st} value={st}>
            {COMPLAINT_STATUS_META[st].label}
          </option>
        ))}
      </select>

      <select
        aria-label="Filter by severity"
        value={filters.severity}
        onChange={(e) =>
          onChange({
            ...filters,
            severity: e.target.value as SeverityLevel | 'ALL',
          })
        }
        className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#142B49]/20 focus:border-[#142B49]"
      >
        <option value="ALL">All Severities</option>
        <option value="Critical">Critical</option>
        <option value="High">High</option>
        <option value="Medium">Medium</option>
        <option value="Low">Low</option>
      </select>

      <select
        aria-label="Filter by village"
        value={filters.village}
        onChange={(e) => onChange({ ...filters, village: e.target.value })}
        className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#142B49]/20 focus:border-[#142B49]"
      >
        <option value="ALL">All Villages</option>
        {villages.map((v) => (
          <option key={v} value={v}>
            {v}
          </option>
        ))}
      </select>

      <select
        aria-label="Sort complaints"
        value={filters.sortBy}
        onChange={(e) =>
          onChange({ ...filters, sortBy: e.target.value as SortOption })
        }
        className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#142B49]/20 focus:border-[#142B49]"
      >
        <option value="NEWEST">Newest First</option>
        <option value="OLDEST">Oldest First</option>
        <option value="SEVERITY_DESC">Highest Severity</option>
        <option value="COST_DESC">Highest Estimate</option>
      </select>

      {hasActive && (
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </button>
      )}
    </div>
  );
}
