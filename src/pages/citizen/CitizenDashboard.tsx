import {
  CheckCircle2,
  Clock,
  FilePlus2,
  FileText,
  Hammer,
  Star,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ComplaintTable } from '../../components/ComplaintTable';
import { DashboardCards } from '../../components/DashboardCards';
import { FilterPanel } from '../../components/FilterPanel';
import { SearchBar } from '../../components/SearchBar';
import { useApp } from '../../context/AppContext';
import { useFilteredComplaints } from '../../hooks/useFilteredComplaints';
import { DashboardLayout } from '../../layouts/DashboardLayout';

export function CitizenDashboard() {
  const { currentUser, complaints } = useApp();
  const [scope, setScope] = useState<'MINE' | 'ALL'>('MINE');

  const myComplaints = complaints.filter(
    (c) => c.citizenId === currentUser?.id
  );
  const activeDataset = scope === 'MINE' ? myComplaints : complaints;

  const { filters, setFilters, villages, filtered, resetFilters } =
    useFilteredComplaints(activeDataset);

  const pendingCount = myComplaints.filter((c) =>
    ['PENDING_VERIFICATION', 'VERIFIED', 'BIDDING_OPEN'].includes(c.status)
  ).length;
  const inProgressCount = myComplaints.filter((c) =>
    [
      'CONTRACTOR_ASSIGNED',
      'WORK_IN_PROGRESS',
      'PENDING_FINAL_INSPECTION',
      'REOPENED',
    ].includes(c.status)
  ).length;
  const completedCount = myComplaints.filter(
    (c) => c.status === 'COMPLETED'
  ).length;

  const awaitingFeedback = myComplaints.filter(
    (c) => c.status === 'COMPLETED' && !c.feedback
  );

  return (
    <DashboardLayout
      title="Citizen Dashboard"
      breadcrumb="ROADCARE / Citizen Workspace"
      action={
        <Link
          to="/citizen/report"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap"
        >
          <FilePlus2 className="w-4 h-4" />
          <span>Report Pothole</span>
        </Link>
      }
    >
      <DashboardCards
        items={[
          {
            label: 'Total Complaints Submitted',
            value: myComplaints.length,
            detail: 'Your logged road reports',
            icon: FileText,
            tone: 'navy',
          },
          {
            label: 'Pending Complaints',
            value: pendingCount,
            detail: 'Verification or bidding stage',
            icon: Clock,
            tone: 'amber',
          },
          {
            label: 'Repairs in Progress',
            value: inProgressCount,
            detail: 'Contractor assigned or working',
            icon: Hammer,
            tone: 'slate',
          },
          {
            label: 'Completed Complaints',
            value: completedCount,
            detail: 'Verified by Panchayat',
            icon: CheckCircle2,
            tone: 'green',
          },
        ]}
      />

      {awaitingFeedback.length > 0 && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Star className="w-5 h-5 text-emerald-700 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-emerald-950">
                {awaitingFeedback.length} completed repair awaiting your rating
              </p>
              <p className="text-xs text-emerald-800">
                Open {awaitingFeedback[0].id} ({awaitingFeedback[0].roadName}) to
                submit your citizen quality review.
              </p>
            </div>
          </div>
          <Link
            to={`/complaints/${awaitingFeedback[0].id}`}
            className="px-3.5 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 transition-colors"
          >
            Rate Completed Repair
          </Link>
        </div>
      )}

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => setScope('MINE')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                scope === 'MINE'
                  ? 'bg-white text-[#142B49] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              My Complaints ({myComplaints.length})
            </button>
            <button
              type="button"
              onClick={() => setScope('ALL')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                scope === 'ALL'
                  ? 'bg-white text-[#142B49] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Panchayat Reports ({complaints.length})
            </button>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <SearchBar
            value={filters.query}
            onChange={(query) => setFilters({ ...filters, query })}
          />
          <FilterPanel
            filters={filters}
            villages={villages}
            onChange={setFilters}
            onReset={resetFilters}
          />
        </div>

        <ComplaintTable
          complaints={filtered}
          emptyMessage="No complaints found. Submit a new road damage report to begin tracking."
          emptyActionLabel="Report a Pothole"
          emptyActionTo="/citizen/report"
          getActionLink={(c) => ({
            label:
              c.status === 'COMPLETED' && !c.feedback && c.citizenId === currentUser?.id
                ? 'Track & Rate'
                : 'Track Progress',
            to: `/complaints/${c.id}`,
          })}
        />
      </div>
    </DashboardLayout>
  );
}
