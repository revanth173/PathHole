import { ComplaintStatus, SeverityLevel, UserRole } from '../types';

export interface StatusMeta {
  label: string;
  shortLabel: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  stepIndex: number;
  description: string;
}

export const COMPLAINT_STATUS_META: Record<ComplaintStatus, StatusMeta> = {
  PENDING_VERIFICATION: {
    label: 'Pending Verification',
    shortLabel: 'Pending',
    bgClass: 'bg-amber-50',
    textClass: 'text-amber-800',
    borderClass: 'border-amber-200',
    stepIndex: 1,
    description: 'Awaiting Panchayat Authority inspection and validation.',
  },
  REJECTED: {
    label: 'Rejected',
    shortLabel: 'Rejected',
    bgClass: 'bg-red-50',
    textClass: 'text-red-800',
    borderClass: 'border-red-200',
    stepIndex: 2,
    description: 'Complaint closed after authority review.',
  },
  VERIFIED: {
    label: 'Verified',
    shortLabel: 'Verified',
    bgClass: 'bg-sky-50',
    textClass: 'text-sky-800',
    borderClass: 'border-sky-200',
    stepIndex: 3,
    description: 'Approved with severity classification and cost estimate.',
  },
  BIDDING_OPEN: {
    label: 'Bidding Open',
    shortLabel: 'Bidding',
    bgClass: 'bg-indigo-50',
    textClass: 'text-indigo-800',
    borderClass: 'border-indigo-200',
    stepIndex: 4,
    description: 'Open for sealed quotations from verified contractors.',
  },
  CONTRACTOR_ASSIGNED: {
    label: 'Contractor Assigned',
    shortLabel: 'Assigned',
    bgClass: 'bg-blue-50',
    textClass: 'text-blue-800',
    borderClass: 'border-blue-200',
    stepIndex: 5,
    description: 'Repair contract awarded; mobilization scheduled.',
  },
  WORK_IN_PROGRESS: {
    label: 'Work In Progress',
    shortLabel: 'In Progress',
    bgClass: 'bg-amber-50',
    textClass: 'text-amber-900',
    borderClass: 'border-amber-300',
    stepIndex: 6,
    description: 'Road repair actively underway with photographic logs.',
  },
  PENDING_FINAL_INSPECTION: {
    label: 'Pending Final Inspection',
    shortLabel: 'Inspection',
    bgClass: 'bg-violet-50',
    textClass: 'text-violet-800',
    borderClass: 'border-violet-200',
    stepIndex: 7,
    description: 'Completion report submitted; awaiting Panchayat verification.',
  },
  COMPLETED: {
    label: 'Completed',
    shortLabel: 'Completed',
    bgClass: 'bg-emerald-50',
    textClass: 'text-emerald-800',
    borderClass: 'border-emerald-200',
    stepIndex: 8,
    description: 'Repair verified and published for citizen feedback.',
  },
  REOPENED: {
    label: 'Reopened',
    shortLabel: 'Reopened',
    bgClass: 'bg-orange-50',
    textClass: 'text-orange-800',
    borderClass: 'border-orange-300',
    stepIndex: 6,
    description: 'Returned to contractor for quality remediation.',
  },
  ESCALATED: {
    label: 'Escalated',
    shortLabel: 'Escalated',
    bgClass: 'bg-rose-50',
    textClass: 'text-rose-800',
    borderClass: 'border-rose-300',
    stepIndex: 9,
    description: 'Escalated to District / PWD higher authorities.',
  },
};

export const SEVERITY_META: Record<SeverityLevel, { colorClass: string; weight: number }> = {
  Low: { colorClass: 'text-slate-700', weight: 1 },
  Medium: { colorClass: 'text-amber-700', weight: 2 },
  High: { colorClass: 'text-orange-700', weight: 3 },
  Critical: { colorClass: 'text-red-700', weight: 4 },
};

export const ROLE_LABELS: Record<UserRole, string> = {
  CITIZEN: 'Citizen',
  AUTHORITY: 'Panchayat Authority',
  CONTRACTOR: 'Contractor',
  ADMIN: 'Administrator',
};

export const ROLE_HOME_ROUTES: Record<UserRole, string> = {
  CITIZEN: '/citizen',
  AUTHORITY: '/authority',
  CONTRACTOR: '/contractor',
  ADMIN: '/admin',
};

export const ALL_STATUSES: ComplaintStatus[] = [
  'PENDING_VERIFICATION',
  'VERIFIED',
  'BIDDING_OPEN',
  'CONTRACTOR_ASSIGNED',
  'WORK_IN_PROGRESS',
  'PENDING_FINAL_INSPECTION',
  'COMPLETED',
  'REOPENED',
  'ESCALATED',
  'REJECTED',
];
