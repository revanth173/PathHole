import { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  FileWarning,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ComplaintTable } from '../../components/ComplaintTable';
import { ConfirmationModal } from '../../components/ConfirmationModal';
import { DashboardCards } from '../../components/DashboardCards';
import { FilterPanel } from '../../components/FilterPanel';
import { SearchBar } from '../../components/SearchBar';
import { StatusBadge } from '../../components/StatusBadge';
import { useApp } from '../../context/AppContext';
import { useFilteredComplaints } from '../../hooks/useFilteredComplaints';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { adminService } from '../../services/adminService';
import { complaintService } from '../../services/complaintService';
import { Complaint, UserRole } from '../../types';
import { formatDateTime, formatINR } from '../../utils/formatters';
import { ROLE_LABELS } from '../../utils/statusConfig';

export function AdminDashboard() {
  const {
    currentUser,
    users,
    complaints,
    quotations,
    logs,
    refreshData,
    showToast,
  } = useApp();

  const [tab, setTab] = useState<
    'USERS' | 'COMPLAINTS' | 'QUOTATIONS' | 'DUPLICATES' | 'LOGS'
  >('USERS');
  const [roleFilter, setRoleFilter] = useState<UserRole | 'ALL'>('ALL');
  const [escalationTarget, setEscalationTarget] = useState<{
    complaint: Complaint;
    outcome: 'RETURN_TO_BIDDING' | 'MARK_COMPLETED';
  } | null>(null);

  const { filters, setFilters, villages, filtered, resetFilters } =
    useFilteredComplaints(complaints);

  if (!currentUser) return null;

  const pendingAccounts = users.filter((u) => u.status === 'PENDING_APPROVAL');
  const escalatedComplaints = complaints.filter((c) => c.status === 'ESCALATED');
  const duplicateComplaints = complaints.filter((c) => c.duplicateFlag);

  const visibleUsers =
    roleFilter === 'ALL' ? users : users.filter((u) => u.role === roleFilter);

  const handleStatusChange = async (
    targetId: string,
    status: 'ACTIVE' | 'SUSPENDED'
  ) => {
    await adminService.updateUserStatus(currentUser, targetId, status);
    await refreshData();
    showToast(`Account status updated to ${status}.`);
  };

  const handleRoleChange = async (targetId: string, role: UserRole) => {
    await adminService.updateUserRole(currentUser, targetId, role);
    await refreshData();
    showToast(`Account permission updated to ${ROLE_LABELS[role]}.`);
  };

  const handleDuplicateDecision = async (
    complaintId: string,
    action: 'CLEAR_FLAG' | 'MARK_DUPLICATE_REJECT'
  ) => {
    await adminService.resolveDuplicateFlag(currentUser, complaintId, action);
    await refreshData();
    showToast(
      action === 'CLEAR_FLAG'
        ? `Cleared duplicate flag on ${complaintId}.`
        : `${complaintId} closed as duplicate report.`,
      'info'
    );
  };

  return (
    <DashboardLayout
      title="District Administration & Governance Console"
      breadcrumb="ROADCARE / Administrator"
    >
      <DashboardCards
        items={[
          {
            label: 'Registered Accounts',
            value: users.length,
            detail: `${pendingAccounts.length} awaiting verification`,
            icon: Users,
            tone: 'navy',
          },
          {
            label: 'Total Road Complaints',
            value: complaints.length,
            detail: `${complaints.filter((c) => c.status === 'COMPLETED').length} verified completed`,
            icon: CheckCircle2,
            tone: 'green',
          },
          {
            label: 'Escalations & Duplicates',
            value: escalatedComplaints.length + duplicateComplaints.length,
            detail: `${escalatedComplaints.length} escalated · ${duplicateComplaints.length} duplicate`,
            icon: AlertTriangle,
            tone: 'red',
          },
          {
            label: 'System Audit Events',
            value: logs.length,
            detail: `${quotations.length} quotations logged`,
            icon: Activity,
            tone: 'amber',
          },
        ]}
      />

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
        {[
          {
            id: 'USERS',
            label: `Users & Verifications (${pendingAccounts.length} pending)`,
          },
          { id: 'COMPLAINTS', label: `All & Escalated (${complaints.length})` },
          { id: 'QUOTATIONS', label: `Quotations & Awards (${quotations.length})` },
          {
            id: 'DUPLICATES',
            label: `Duplicate Monitor (${duplicateComplaints.length})`,
          },
          { id: 'LOGS', label: `Activity Logs (${logs.length})` },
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

      {/* Tab 1: Users & Verifications */}
      {tab === 'USERS' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['ALL', 'CITIZEN', 'AUTHORITY', 'CONTRACTOR', 'ADMIN'] as const).map(
                (r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRoleFilter(r)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                      roleFilter === r
                        ? 'bg-[#142B49] text-white border-[#142B49]'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {r === 'ALL' ? 'All Roles' : ROLE_LABELS[r]}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Account Holder</th>
                    <th className="py-3 px-4">Role / Permissions</th>
                    <th className="py-3 px-4">Jurisdiction / License</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {visibleUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">
                          {u.name}
                        </div>
                        <div className="text-xs text-slate-500">
                          {u.email} · {u.phone}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <select
                          aria-label={`Role for ${u.name}`}
                          disabled={u.id === currentUser.id}
                          value={u.role}
                          onChange={(e) =>
                            handleRoleChange(u.id, e.target.value as UserRole)
                          }
                          className="px-2.5 py-1.5 border border-slate-200 rounded-md text-xs font-medium bg-white disabled:opacity-60"
                        >
                          <option value="CITIZEN">Citizen</option>
                          <option value="AUTHORITY">Panchayat Authority</option>
                          <option value="CONTRACTOR">Contractor</option>
                          <option value="ADMIN">Administrator</option>
                        </select>
                      </td>

                      <td className="py-3 px-4 text-xs text-slate-600">
                        <div>{u.villageOrJurisdiction}</div>
                        {u.firmDetails && (
                          <div className="font-mono text-[11px] text-slate-500 mt-0.5">
                            {u.firmDetails.licenseNumber} ·{' '}
                            {u.firmDetails.completedProjectsCount} jobs
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap text-xs font-semibold">
                        {u.status === 'ACTIVE' ? (
                          <span className="text-emerald-700">Verified / Active</span>
                        ) : u.status === 'PENDING_APPROVAL' ? (
                          <span className="text-amber-700">Pending Approval</span>
                        ) : (
                          <span className="text-red-700">Suspended</span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                        {u.status !== 'ACTIVE' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(u.id, 'ACTIVE')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            Verify & Activate
                          </button>
                        )}
                        {u.status === 'ACTIVE' && u.id !== currentUser.id && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(u.id, 'SUSPENDED')}
                            className="px-3 py-1.5 rounded-md border border-red-200 bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100"
                          >
                            Suspend
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: All & Escalated Complaints */}
      {tab === 'COMPLAINTS' && (
        <div className="space-y-5">
          {escalatedComplaints.length > 0 && (
            <div className="bg-rose-50 border border-rose-200 rounded-lg p-5 space-y-3">
              <h3 className="text-sm font-bold text-rose-950">
                Escalated Complaints Requiring District Oversight (
                {escalatedComplaints.length})
              </h3>
              <div className="space-y-2.5">
                {escalatedComplaints.map((c) => (
                  <div
                    key={c.id}
                    className="bg-white border border-rose-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#142B49] tabular-nums">
                          {c.id}
                        </span>
                        <StatusBadge status={c.status} compact />
                      </div>
                      <p className="text-sm font-semibold text-slate-900 mt-1">
                        {c.roadName} ({c.village})
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {c.escalationReason}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/complaints/${c.id}`}
                        className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Inspect
                      </Link>
                      <button
                        type="button"
                        onClick={() =>
                          setEscalationTarget({
                            complaint: c,
                            outcome: 'RETURN_TO_BIDDING',
                          })
                        }
                        className="px-3 py-2 rounded-lg bg-[#142B49] text-white text-xs font-semibold hover:bg-[#0F2138]"
                      >
                        Approve & Open Tender
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setEscalationTarget({
                            complaint: c,
                            outcome: 'MARK_COMPLETED',
                          })
                        }
                        className="px-3 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800"
                      >
                        Mark PWD Resolved
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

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

          <ComplaintTable complaints={filtered} />
        </div>
      )}

      {/* Tab 3: Quotations, Assignments & Contractor Statistics */}
      {tab === 'QUOTATIONS' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Contractor Performance & Repair Statistics
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Contractor Firm</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Bids Placed</th>
                    <th className="py-3 px-4 text-right">Active Works</th>
                    <th className="py-3 px-4 text-right">Awarded Value</th>
                    <th className="py-3 px-4 text-right">Avg. Rating</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {users
                    .filter((u) => u.role === 'CONTRACTOR')
                    .map((contractor) => {
                      const bids = quotations.filter(
                        (q) => q.contractorId === contractor.id
                      );
                      const assigned = complaints.filter(
                        (c) => c.assignedContractorId === contractor.id
                      );
                      const totalAwarded = assigned.reduce(
                        (s, c) => s + (c.awardedAmountINR || 0),
                        0
                      );
                      return (
                        <tr key={contractor.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-900">
                              {contractor.firmDetails?.companyName ||
                                contractor.name}
                            </div>
                            <div className="text-xs font-mono text-slate-500">
                              {contractor.firmDetails?.licenseNumber}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-xs font-semibold">
                            {contractor.status === 'ACTIVE' ? (
                              <span className="text-emerald-700">Verified</span>
                            ) : (
                              <span className="text-amber-700">
                                {contractor.status}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">
                            {bids.length}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">
                            {
                              assigned.filter((c) => c.status !== 'COMPLETED')
                                .length
                            }
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold">
                            {formatINR(totalAwarded)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">
                            {contractor.firmDetails?.averageRating
                              ? `${contractor.firmDetails.averageRating} / 5`
                              : '—'}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                All Submitted Quotations ({quotations.length})
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-white text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Quote ID</th>
                    <th className="py-3 px-4">Complaint</th>
                    <th className="py-3 px-4">Contractor Firm</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4 text-right">Duration</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {quotations.map((q) => (
                    <tr key={q.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono text-xs text-slate-600">
                        {q.id}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-[#142B49]">
                        <Link
                          to={`/complaints/${q.complaintId}`}
                          className="hover:underline"
                        >
                          {q.complaintId}
                        </Link>
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-900">
                        {q.contractorName}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold">
                        {formatINR(q.amountINR)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {q.estimatedDays} days
                      </td>
                      <td className="py-3 px-4 text-xs font-semibold">
                        {q.status === 'SELECTED' ? (
                          <span className="text-emerald-700">Awarded</span>
                        ) : q.status === 'NOT_SELECTED' ? (
                          <span className="text-slate-500">Not Selected</span>
                        ) : (
                          <span className="text-indigo-700">Open / Pending</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Duplicate / Suspicious Reports */}
      {tab === 'DUPLICATES' && (
        <div className="space-y-4">
          {duplicateComplaints.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-lg p-10 text-center text-sm text-slate-500">
              No suspicious or proximity-duplicate reports currently flagged.
            </div>
          ) : (
            duplicateComplaints.map((c) => (
              <div
                key={c.id}
                className="bg-white border border-slate-200 rounded-lg p-5 flex flex-wrap items-start justify-between gap-4"
              >
                <div className="space-y-1.5 max-w-2xl">
                  <div className="flex items-center gap-2">
                    <FileWarning className="w-4 h-4 text-amber-600" />
                    <span className="font-mono text-xs font-bold text-[#142B49] tabular-nums">
                      {c.id}
                    </span>
                    <StatusBadge status={c.status} compact />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">
                    {c.roadName} — {c.village}
                  </h3>
                  <p className="text-xs text-slate-600">{c.description}</p>
                  <p className="text-xs text-amber-800">
                    Submitted by {c.citizenName} within 250m proximity cluster (
                    {c.duplicateClusterId || 'Location overlap'}).
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/complaints/${c.id}`}
                    className="px-3 py-1.5 rounded-md border border-slate-200 text-xs font-semibold text-slate-700"
                  >
                    Compare
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleDuplicateDecision(c.id, 'CLEAR_FLAG')}
                    className="px-3 py-1.5 rounded-md bg-[#142B49] text-white text-xs font-semibold"
                  >
                    Verify as Distinct
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleDuplicateDecision(c.id, 'MARK_DUPLICATE_REJECT')
                    }
                    className="px-3 py-1.5 rounded-md bg-red-600 text-white text-xs font-semibold"
                  >
                    Close as Duplicate
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 5: Activity Logs */}
      {tab === 'LOGS' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Actor</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Target</th>
                  <th className="py-3 px-4">Audit Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono text-slate-500 tabular-nums whitespace-nowrap">
                      {formatDateTime(log.timestamp)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="font-semibold text-slate-900">
                        {log.actorName}
                      </span>{' '}
                      <span className="text-slate-500">
                        ({ROLE_LABELS[log.actorRole]})
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-[#142B49] whitespace-nowrap">
                      {log.action}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-700 whitespace-nowrap">
                      {log.targetId}
                    </td>
                    <td className="py-3 px-4 text-slate-600 min-w-[260px]">
                      {log.details}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <ConfirmationModal
        open={Boolean(escalationTarget)}
        title={
          escalationTarget?.outcome === 'RETURN_TO_BIDDING'
            ? `Approve District Budget & Open Bidding (${escalationTarget?.complaint.id})`
            : `Mark District PWD Work Completed (${escalationTarget?.complaint.id})`
        }
        description={
          escalationTarget?.outcome === 'RETURN_TO_BIDDING'
            ? 'Authorizes the higher repair estimate and returns the project to open contractor bidding.'
            : 'Records District PWD resolution and publishes the completed status.'
        }
        confirmLabel="Confirm Resolution"
        tone="navy"
        requireReason
        reasonLabel="District Governance Notes *"
        reasonPlaceholder="Enter district engineering approval or PWD work order summary..."
        onCancel={() => setEscalationTarget(null)}
        onConfirm={async (notes) => {
          if (!escalationTarget || !notes) return;
          await complaintService.resolveEscalation(
            currentUser,
            escalationTarget.complaint.id,
            escalationTarget.outcome,
            notes
          );
          setEscalationTarget(null);
          await refreshData();
          showToast(`Escalation ${escalationTarget.complaint.id} updated.`);
        }}
      />
    </DashboardLayout>
  );
}
