import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Gavel,
  Hammer,
  RotateCcw,
  ShieldCheck,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { ComplaintStatus } from '../types';
import { COMPLAINT_STATUS_META } from '../utils/statusConfig';

const STATUS_ICONS: Record<ComplaintStatus, typeof Clock> = {
  PENDING_VERIFICATION: Clock,
  REJECTED: XCircle,
  VERIFIED: ShieldCheck,
  BIDDING_OPEN: Gavel,
  CONTRACTOR_ASSIGNED: UserCheck,
  WORK_IN_PROGRESS: Hammer,
  PENDING_FINAL_INSPECTION: ClipboardCheck,
  COMPLETED: CheckCircle2,
  REOPENED: RotateCcw,
  ESCALATED: AlertTriangle,
};

interface StatusBadgeProps {
  status: ComplaintStatus;
  compact?: boolean;
}

export function StatusBadge({ status, compact = false }: StatusBadgeProps) {
  const meta = COMPLAINT_STATUS_META[status];
  const Icon = STATUS_ICONS[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium whitespace-nowrap shrink-0 ${meta.bgClass} ${meta.textClass} ${meta.borderClass}`}
      title={meta.description}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{compact ? meta.shortLabel : meta.label}</span>
    </span>
  );
}
