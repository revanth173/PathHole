import { useState } from 'react';
import { ArrowRight, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Complaint } from '../types';
import { formatCoords, formatINR } from '../utils/formatters';
import { StatusBadge } from './StatusBadge';

const BOUNDS = {
  minLat: 20.69,
  maxLat: 20.84,
  minLng: 78.55,
  maxLng: 78.82,
};

function getPinColor(status: Complaint['status']): string {
  switch (status) {
    case 'COMPLETED':
      return 'bg-emerald-600 border-white text-white';
    case 'ESCALATED':
    case 'REOPENED':
    case 'REJECTED':
      return 'bg-red-600 border-white text-white';
    case 'WORK_IN_PROGRESS':
    case 'CONTRACTOR_ASSIGNED':
    case 'PENDING_FINAL_INSPECTION':
      return 'bg-[#F59E0B] border-slate-900 text-slate-950';
    default:
      return 'bg-[#142B49] border-white text-white';
  }
}

export function CoordinateMapGrid({
  complaints,
}: {
  complaints: Complaint[];
}) {
  const [selectedId, setSelectedId] = useState<string | null>(
    complaints[0]?.id || null
  );

  const selected =
    complaints.find((c) => c.id === selectedId) || complaints[0] || null;

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Panchayat Road Repair Spatial Plot
          </h3>
          <p className="text-xs text-slate-500">
            Click any pin to inspect complaint location, severity, and repair status
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#142B49]" />
            Verification / Bidding
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />
            Active Repair
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
            Completed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600" />
            Escalated / Reopened
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3">
        <div className="lg:col-span-2 relative h-72 sm:h-80 bg-slate-100 overflow-hidden border-b lg:border-b-0 lg:border-r border-slate-200">
          <div
            className="absolute inset-0 opacity-45"
            style={{
              backgroundImage:
                'linear-gradient(to right, #cbd5e1 1px, transparent 1px), linear-gradient(to bottom, #cbd5e1 1px, transparent 1px)',
              backgroundSize: '36px 36px',
            }}
          />

          <svg
            className="absolute inset-0 w-full h-full pointer-events-none"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            <path
              d="M 6 80 Q 45 55 94 20"
              fill="none"
              stroke="#94a3b8"
              strokeWidth="1"
              strokeDasharray="2 1.5"
            />
            <path
              d="M 18 15 Q 48 48 75 88"
              fill="none"
              stroke="#cbd5e1"
              strokeWidth="0.9"
            />
          </svg>

          {complaints.map((c) => {
            const leftPct = Math.min(
              92,
              Math.max(
                8,
                ((c.coordinates.lng - BOUNDS.minLng) /
                  (BOUNDS.maxLng - BOUNDS.minLng)) *
                  100
              )
            );
            const topPct = Math.min(
              90,
              Math.max(
                10,
                100 -
                  ((c.coordinates.lat - BOUNDS.minLat) /
                    (BOUNDS.maxLat - BOUNDS.minLat)) *
                    100
              )
            );
            const isSelected = selected?.id === c.id;

            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedId(c.id)}
                style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                title={`${c.id} — ${c.roadName}`}
                className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 flex items-center justify-center transition-transform ${getPinColor(
                  c.status
                )} ${
                  isSelected ? 'w-8 h-8 scale-110 z-20 shadow-md' : 'w-6 h-6 z-10 hover:scale-110'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
              </button>
            );
          })}
        </div>

        <div className="p-5 flex flex-col justify-between bg-white">
          {selected ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-[#142B49] tabular-nums">
                  {selected.id}
                </span>
                <StatusBadge status={selected.status} compact />
              </div>

              <div>
                <h4 className="text-base font-semibold text-slate-900">
                  {selected.roadName}
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  {selected.village} · {selected.landmark}
                </p>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                {selected.description}
              </p>

              <dl className="pt-2 border-t border-slate-100 space-y-1.5 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Coordinates</dt>
                  <dd className="font-mono tabular-nums text-slate-800">
                    {formatCoords(selected.coordinates.lat, selected.coordinates.lng)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Severity</dt>
                  <dd className="font-semibold text-slate-900">
                    {selected.verifiedSeverity || selected.reportedSeverity}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">Budget / Award</dt>
                  <dd className="font-mono tabular-nums font-medium text-slate-900">
                    {formatINR(selected.awardedAmountINR ?? selected.estimatedCostINR)}
                  </dd>
                </div>
              </dl>
            </div>
          ) : (
            <p className="text-sm text-slate-500">No complaints to plot.</p>
          )}

          {selected && (
            <Link
              to={`/complaints/${selected.id}`}
              className="mt-4 inline-flex items-center justify-center gap-1.5 w-full px-4 py-2 rounded-lg bg-[#142B49] text-white text-xs font-semibold hover:bg-[#0F2138] transition-colors"
            >
              <span>Inspect Complaint Record</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
