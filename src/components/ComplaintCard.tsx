import { ArrowRight, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Complaint } from '../types';
import { formatCoords, formatDate, formatINR } from '../utils/formatters';
import { SEVERITY_META } from '../utils/statusConfig';
import { SafeImage } from './SafeImage';
import { StatusBadge } from './StatusBadge';

interface ComplaintCardProps {
  complaint: Complaint;
  actionLabel?: string;
  actionTo?: string;
}

export function ComplaintCard({
  complaint,
  actionLabel = 'View Details',
  actionTo,
}: ComplaintCardProps) {
  const effectiveSeverity =
    complaint.verifiedSeverity || complaint.reportedSeverity;
  const targetLink = actionTo || `/complaints/${complaint.id}`;
  const previewPhoto =
    complaint.completedPhotos[0] ||
    complaint.wipPhotos[0] ||
    complaint.initialPhotos[0];

  return (
    <article className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col justify-between transition-colors hover:border-slate-300">
      <div>
        <div className="relative h-44 bg-slate-100 overflow-hidden">
          <SafeImage
            src={previewPhoto}
            alt={`${complaint.roadName} in ${complaint.village}`}
            className="w-full h-full object-cover"
          />
          <div className="absolute top-3 left-3">
            <StatusBadge status={complaint.status} compact />
          </div>
          {complaint.duplicateFlag && (
            <div className="absolute top-3 right-3 px-2 py-1 rounded-md bg-rose-600 text-white text-[11px] font-medium">
              Duplicate Alert
            </div>
          )}
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
            <span className="font-mono font-medium text-[#142B49] tabular-nums">
              {complaint.id}
            </span>
            <span className="tabular-nums">{formatDate(complaint.createdAt)}</span>
          </div>

          <h3 className="mt-2 text-base font-semibold text-slate-900 leading-snug">
            {complaint.roadName}
          </h3>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
            <span>{complaint.village}</span>
            <span aria-hidden="true">·</span>
            <span className={`font-medium ${SEVERITY_META[effectiveSeverity].colorClass}`}>
              {effectiveSeverity} Severity
            </span>
            {complaint.estimatedCostINR ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums font-medium text-slate-800">
                  {formatINR(complaint.estimatedCostINR)}
                </span>
              </>
            ) : null}
          </div>

          <p className="mt-3 text-sm text-slate-600 line-clamp-2 leading-relaxed">
            {complaint.description}
          </p>
        </div>
      </div>

      <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-between gap-3 bg-slate-50/50">
        <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 font-mono tabular-nums truncate">
          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="truncate">
            {formatCoords(complaint.coordinates.lat, complaint.coordinates.lng)}
          </span>
        </span>
        <Link
          to={targetLink}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#142B49] hover:text-[#F59E0B] transition-colors whitespace-nowrap shrink-0"
        >
          <span>{actionLabel}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </article>
  );
}
