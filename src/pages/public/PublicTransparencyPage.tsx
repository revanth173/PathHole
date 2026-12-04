import {
  CheckCircle2,
  FileText,
  IndianRupee,
  Star,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ComplaintTable } from '../../components/ComplaintTable';
import { CoordinateMapGrid } from '../../components/CoordinateMapGrid';
import { DashboardCards } from '../../components/DashboardCards';
import { FilterPanel } from '../../components/FilterPanel';
import { SafeImage } from '../../components/SafeImage';
import { SearchBar } from '../../components/SearchBar';
import { useApp } from '../../context/AppContext';
import { useFilteredComplaints } from '../../hooks/useFilteredComplaints';
import { PublicLayout } from '../../layouts/PublicLayout';
import { formatDate, formatINR } from '../../utils/formatters';

export function PublicTransparencyPage() {
  const { complaints, currentUser } = useApp();
  const { filters, setFilters, villages, filtered, resetFilters } =
    useFilteredComplaints(complaints);

  const completed = complaints.filter((c) => c.status === 'COMPLETED');
  const totalBudget = complaints.reduce(
    (sum, c) => sum + (c.awardedAmountINR ?? c.estimatedCostINR ?? 0),
    0
  );
  const rated = completed.filter((c) => c.feedback);
  const avgRating =
    rated.length > 0
      ? (
          rated.reduce((s, c) => s + (c.feedback?.rating || 0), 0) / rated.length
        ).toFixed(1)
      : '—';

  const reportHref =
    currentUser?.role === 'CITIZEN' ? '/citizen/report' : '/login';

  return (
    <PublicLayout>
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#142B49] uppercase tracking-wider">
              Open Civic Accountability Ledger
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#142B49] tracking-tight">
              Public Road Repair Transparency Dashboard
            </h1>
            <p className="mt-1.5 text-sm text-slate-600 max-w-2xl">
              Inspect every reported pothole, approved budget estimate, awarded
              contractor bid, and verified before-and-after repair outcome.
            </p>
          </div>
          <Link
            to={reportHref}
            className="px-4 py-2.5 rounded-lg bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            Report a Pothole
          </Link>
        </div>

        <DashboardCards
          items={[
            {
              label: 'Total Public Reports',
              value: complaints.length,
              detail: 'Logged across Panchayats',
              icon: FileText,
              tone: 'navy',
            },
            {
              label: 'Verified Completed Works',
              value: completed.length,
              detail: `${Math.round(
                (completed.length / Math.max(1, complaints.length)) * 100
              )}% completion rate`,
              icon: CheckCircle2,
              tone: 'green',
            },
            {
              label: 'Approved & Awarded Funds',
              value: formatINR(totalBudget),
              detail: 'Estimated & contracted total',
              icon: IndianRupee,
              tone: 'amber',
            },
            {
              label: 'Citizen Quality Rating',
              value: avgRating === '—' ? '—' : `${avgRating} / 5`,
              detail: `${rated.length} verified citizen reviews`,
              icon: Star,
              tone: 'slate',
            },
          ]}
        />

        <CoordinateMapGrid complaints={filtered} />

        {/* Searchable & Filterable Public Ledger */}
        <section className="space-y-4">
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
            getActionLink={(c) => ({
              label: 'View Audit',
              to: `/complaints/${c.id}`,
            })}
          />
        </section>

        {/* Verified Completed Before / After Showcase */}
        {completed.length > 0 && (
          <section className="space-y-4 pt-4">
            <div>
              <h2 className="font-display text-xl font-bold text-[#142B49]">
                Verified Before & After Outcomes
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Published after Panchayat final quality inspection
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {completed.map((c) => (
                <article
                  key={c.id}
                  className="bg-white border border-slate-200 rounded-lg p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="font-mono text-xs font-semibold text-[#142B49] tabular-nums">
                        {c.id}
                      </span>
                      <h3 className="text-base font-bold text-slate-900 mt-0.5">
                        {c.roadName}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {c.village} · Contractor: {c.assignedContractorName} ·{' '}
                        <span className="font-mono tabular-nums">
                          {formatINR(c.awardedAmountINR)}
                        </span>
                      </p>
                    </div>
                    <Link
                      to={`/complaints/${c.id}`}
                      className="text-xs font-semibold text-[#142B49] hover:text-[#F59E0B] whitespace-nowrap"
                    >
                      Full Record
                    </Link>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <span className="block text-[11px] font-semibold text-slate-500">
                        Before Repair
                      </span>
                      <div className="rounded-md overflow-hidden border border-slate-200 h-36">
                        <SafeImage
                          src={c.beforePhotos[0] || c.initialPhotos[0]}
                          alt={`${c.roadName} before repair`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <span className="block text-[11px] font-semibold text-emerald-700">
                        Verified Completed
                      </span>
                      <div className="rounded-md overflow-hidden border border-slate-200 h-36">
                        <SafeImage
                          src={c.completedPhotos[0]}
                          alt={`${c.roadName} after repair`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                  </div>

                  {c.feedback ? (
                    <div className="p-3 rounded-md bg-slate-50 border border-slate-200 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-800">
                          Citizen Feedback — {c.feedback.citizenName}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono font-semibold text-amber-700 tabular-nums">
                          <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                          {c.feedback.rating}/5
                        </span>
                      </div>
                      <p className="text-slate-600">{c.feedback.comment}</p>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">
                      Completed on {formatDate(c.verifiedCompletedAt)} · Awaiting citizen rating
                    </p>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}
      </div>
    </PublicLayout>
  );
}
