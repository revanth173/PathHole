import {
  AlertTriangle,
  ClipboardCheck,
  Clock,
  Gavel,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ComplaintTable } from '../../components/ComplaintTable';
import { DashboardCards } from '../../components/DashboardCards';
import { FilterPanel } from '../../components/FilterPanel';
import { SearchBar } from '../../components/SearchBar';
import { useApp } from '../../context/AppContext';
import { useFilteredComplaints } from '../../hooks/useFilteredComplaints';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Complaint } from '../../types';

export function AuthorityDashboard() {
  const { complaints } = useApp();
  const { filters, setFilters, villages, filtered, resetFilters } =
    useFilteredComplaints(complaints);

  const pendingVerify = complaints.filter(
    (c) => c.status === 'PENDING_VERIFICATION'
  ).length;
  const openBidding = complaints.filter(
    (c) => c.status === 'BIDDING_OPEN'
  ).length;
  const pendingInspect = complaints.filter(
    (c) => c.status === 'PENDING_FINAL_INSPECTION'
  ).length;
  const attentionCount = complaints.filter((c) =>
    ['ESCALATED', 'REOPENED'].includes(c.status)
  ).length;

  const getContextualLink = (c: Complaint) => {
    if (c.status === 'PENDING_VERIFICATION' || c.status === 'VERIFIED') {
      return { label: 'Verify', to: `/authority/verify/${c.id}` };
    }
    if (c.status === 'BIDDING_OPEN') {
      return { label: 'Compare Bids', to: `/authority/bidding/${c.id}` };
    }
    if (
      c.status === 'PENDING_FINAL_INSPECTION' ||
      c.status === 'WORK_IN_PROGRESS' ||
      c.status === 'CONTRACTOR_ASSIGNED'
    ) {
      return { label: 'Inspect Work', to: `/authority/repairs/${c.id}` };
    }
    return { label: 'View Record', to: `/complaints/${c.id}` };
  };

  return (
    <DashboardLayout
      title="Panchayat Authority Dashboard"
      breadcrumb="ROADCARE / Panchayat Authority"
      action={
        <div className="flex items-center gap-2">
          <Link
            to="/authority/verify"
            className="px-3.5 py-2 rounded-lg bg-[#142B49] text-white text-xs font-semibold hover:bg-[#0F2138] whitespace-nowrap"
          >
            Verification Queue ({pendingVerify})
          </Link>
        </div>
      }
    >
      <DashboardCards
        items={[
          {
            label: 'Pending Verification',
            value: pendingVerify,
            detail: 'New citizen reports',
            icon: Clock,
            tone: 'amber',
          },
          {
            label: 'Bidding Open Tenders',
            value: openBidding,
            detail: 'Accepting contractor quotes',
            icon: Gavel,
            tone: 'navy',
          },
          {
            label: 'Pending Final Inspection',
            value: pendingInspect,
            detail: 'Awaiting completion sign-off',
            icon: ClipboardCheck,
            tone: 'green',
          },
          {
            label: 'Escalated / Reopened',
            value: attentionCount,
            detail: 'Requires supervisory action',
            icon: AlertTriangle,
            tone: 'red',
          },
        ]}
      />

      <div className="space-y-4">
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
          getActionLink={getContextualLink}
        />
      </div>
    </DashboardLayout>
  );
}
