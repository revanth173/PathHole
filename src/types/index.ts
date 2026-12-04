export type UserRole = 'CITIZEN' | 'AUTHORITY' | 'CONTRACTOR' | 'ADMIN';

export type AccountStatus = 'ACTIVE' | 'PENDING_APPROVAL' | 'SUSPENDED';

export type ComplaintStatus =
  | 'PENDING_VERIFICATION'
  | 'REJECTED'
  | 'VERIFIED'
  | 'BIDDING_OPEN'
  | 'CONTRACTOR_ASSIGNED'
  | 'WORK_IN_PROGRESS'
  | 'PENDING_FINAL_INSPECTION'
  | 'COMPLETED'
  | 'REOPENED'
  | 'ESCALATED';

export type SeverityLevel = 'Low' | 'Medium' | 'High' | 'Critical';

export interface ContractorFirmDetails {
  companyName: string;
  licenseNumber: string;
  specialization: string;
  yearsExperience: number;
  serviceDistricts: string[];
  averageRating: number;
  completedProjectsCount: number;
}

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  phone: string;
  role: UserRole;
  status: AccountStatus;
  villageOrJurisdiction: string;
  designation?: string;
  firmDetails?: ContractorFirmDetails;
  notificationPrefs: {
    statusUpdates: boolean;
    biddingAlerts: boolean;
    inspectionReminders: boolean;
  };
  createdAt: string;
}

export interface Coordinates {
  lat: number;
  lng: number;
  source: 'GPS' | 'MANUAL';
}

export interface TimelineEvent {
  id: string;
  stepNumber: number;
  status: ComplaintStatus;
  title: string;
  description: string;
  actorName: string;
  actorRole: UserRole | 'SYSTEM';
  timestamp: string;
}

export interface ProgressUpdate {
  id: string;
  stage: 'BEFORE_REPAIR' | 'WORK_IN_PROGRESS' | 'COMPLETED_WORK';
  description: string;
  photos: string[];
  actorName: string;
  timestamp: string;
}

export interface CitizenFeedback {
  id: string;
  complaintId: string;
  citizenId: string;
  citizenName: string;
  rating: number;
  comment: string;
  submittedAt: string;
}

export interface Complaint {
  id: string;
  citizenId: string;
  citizenName: string;
  roadName: string;
  village: string;
  panchayat: string;
  landmark: string;
  description: string;
  reportedSeverity: SeverityLevel;
  verifiedSeverity?: SeverityLevel;
  coordinates: Coordinates;
  initialPhotos: string[];
  status: ComplaintStatus;
  estimatedCostINR?: number;
  aiSuggestedCostINR?: number;
  aiEstimatedAreaSqM?: number;
  aiRecommendedMethod?: string;
  aiAssessmentSummary?: string;
  biddingDeadline?: string;
  assignedContractorId?: string;
  assignedContractorName?: string;
  awardedQuotationId?: string;
  awardedAmountINR?: number;
  rejectionReason?: string;
  escalationReason?: string;
  escalatedTo?: string;
  reopenReason?: string;
  beforePhotos: string[];
  wipPhotos: string[];
  completedPhotos: string[];
  progressUpdates: ProgressUpdate[];
  completionReportNotes?: string;
  completionSubmittedAt?: string;
  verifiedCompletedAt?: string;
  feedback?: CitizenFeedback;
  duplicateFlag?: boolean;
  duplicateClusterId?: string;
  timelineHistory: TimelineEvent[];
  createdAt: string;
  updatedAt: string;
}

export type QuotationStatus = 'PENDING' | 'SELECTED' | 'NOT_SELECTED';

export interface Quotation {
  id: string;
  complaintId: string;
  contractorId: string;
  contractorName: string;
  contractorRating: number;
  contractorCompletedJobs: number;
  amountINR: number;
  estimatedDays: number;
  methodologyNotes: string;
  warrantyMonths: number;
  status: QuotationStatus;
  submittedAt: string;
}

export interface AppNotification {
  id: string;
  targetRole: UserRole | 'ALL';
  targetUserId?: string;
  title: string;
  message: string;
  complaintId?: string;
  type: 'info' | 'success' | 'warning' | 'danger';
  read: boolean;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  targetType: 'COMPLAINT' | 'QUOTATION' | 'USER' | 'SYSTEM';
  targetId: string;
  details: string;
  timestamp: string;
}
