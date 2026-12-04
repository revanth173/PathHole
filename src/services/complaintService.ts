import {
  CitizenFeedback,
  Complaint,
  Coordinates,
  SeverityLevel,
  User,
} from '../types';
import { generateComplaintId, getDistanceKm } from '../utils/formatters';
import { appendLog, pushNotification, storageClient } from './storageClient';

export interface CreateComplaintInput {
  roadName: string;
  village: string;
  panchayat: string;
  landmark: string;
  description: string;
  reportedSeverity: SeverityLevel;
  coordinates: Coordinates;
  initialPhotos: string[];
  aiSuggestedCostINR?: number;
  aiEstimatedAreaSqM?: number;
  aiRecommendedMethod?: string;
  aiAssessmentSummary?: string;
}

export interface VerifyComplaintInput {
  verifiedSeverity: SeverityLevel;
  estimatedCostINR: number;
  biddingDeadline: string;
  openBiddingImmediately: boolean;
}

export const complaintService = {
  async listComplaints(): Promise<Complaint[]> {
    const list = storageClient.getComplaints();
    return [...list].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  async getComplaintById(id: string): Promise<Complaint | null> {
    const list = storageClient.getComplaints();
    return (
      list.find((c) => c.id.toLowerCase() === id.trim().toLowerCase()) || null
    );
  },

  async submitComplaint(
    citizen: User,
    input: CreateComplaintInput
  ): Promise<Complaint> {
    if (citizen.role !== 'CITIZEN' && citizen.role !== 'ADMIN') {
      throw new Error('Only registered citizens can submit new road complaints.');
    }

    const existing = storageClient.getComplaints();
    const id = generateComplaintId(existing.map((c) => c.id));
    const now = new Date().toISOString();

    // Check for nearby potential duplicate reports (within 0.25 km and still active)
    const nearbyDuplicate = existing.find(
      (c) =>
        c.status !== 'COMPLETED' &&
        c.status !== 'REJECTED' &&
        getDistanceKm(
          c.coordinates.lat,
          c.coordinates.lng,
          input.coordinates.lat,
          input.coordinates.lng
        ) < 0.25
    );

    const newComplaint: Complaint = {
      id,
      citizenId: citizen.id,
      citizenName: citizen.name,
      roadName: input.roadName.trim(),
      village: input.village.trim(),
      panchayat: input.panchayat.trim() || `${input.village.trim()} Gram Panchayat`,
      landmark: input.landmark.trim(),
      description: input.description.trim(),
      reportedSeverity: input.reportedSeverity,
      coordinates: input.coordinates,
      initialPhotos: input.initialPhotos,
      aiSuggestedCostINR: input.aiSuggestedCostINR,
      aiEstimatedAreaSqM: input.aiEstimatedAreaSqM,
      aiRecommendedMethod: input.aiRecommendedMethod,
      aiAssessmentSummary: input.aiAssessmentSummary,
      status: 'PENDING_VERIFICATION',
      beforePhotos: [],
      wipPhotos: [],
      completedPhotos: [],
      progressUpdates: [],
      duplicateFlag: Boolean(nearbyDuplicate),
      duplicateClusterId: nearbyDuplicate
        ? nearbyDuplicate.duplicateClusterId || `DUP-${nearbyDuplicate.id}`
        : undefined,
      timelineHistory: [
        {
          id: `tl-${Date.now()}`,
          stepNumber: 1,
          status: 'PENDING_VERIFICATION',
          title: 'Complaint Submitted',
          description: nearbyDuplicate
            ? `Report filed with location evidence. System flagged proximity to ${nearbyDuplicate.id}.`
            : 'Citizen submitted pothole report with photographic and location evidence.',
          actorName: citizen.name,
          actorRole: citizen.role,
          timestamp: now,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };

    storageClient.saveComplaints([newComplaint, ...existing]);

    appendLog({
      actorId: citizen.id,
      actorName: citizen.name,
      actorRole: citizen.role,
      action: 'SUBMIT_COMPLAINT',
      targetType: 'COMPLAINT',
      targetId: newComplaint.id,
      details: `Reported ${input.reportedSeverity} severity damage on ${newComplaint.roadName}, ${newComplaint.village}.`,
    });

    pushNotification({
      targetRole: 'AUTHORITY',
      title: 'New Pothole Report Pending Verification',
      message: `${newComplaint.id} on ${newComplaint.roadName} (${newComplaint.village}) awaits inspection.`,
      complaintId: newComplaint.id,
      type: 'warning',
    });

    if (nearbyDuplicate) {
      pushNotification({
        targetRole: 'ADMIN',
        title: 'Potential Duplicate Report Flagged',
        message: `${newComplaint.id} was reported within 250m of ${nearbyDuplicate.id}.`,
        complaintId: newComplaint.id,
        type: 'warning',
      });
    }

    return newComplaint;
  },

  async verifyAndEstimate(
    authority: User,
    complaintId: string,
    input: VerifyComplaintInput
  ): Promise<Complaint> {
    if (authority.role !== 'AUTHORITY' && authority.role !== 'ADMIN') {
      throw new Error('Only authorized Panchayat Authorities can verify complaints.');
    }

    const list = storageClient.getComplaints();
    const index = list.findIndex((c) => c.id === complaintId);
    if (index === -1) throw new Error('Complaint not found.');

    const current = list[index];
    const now = new Date().toISOString();
    const nextStatus = input.openBiddingImmediately ? 'BIDDING_OPEN' : 'VERIFIED';

    const newEvents = [
      ...current.timelineHistory,
      {
        id: `tl-${Date.now()}-v`,
        stepNumber: 3,
        status: 'VERIFIED' as const,
        title: `Verified (${input.verifiedSeverity} Severity · ₹${input.estimatedCostINR.toLocaleString('en-IN')})`,
        description: `Panchayat Authority validated report and set estimated repair budget.`,
        actorName: authority.name,
        actorRole: authority.role,
        timestamp: now,
      },
    ];

    if (input.openBiddingImmediately) {
      newEvents.push({
        id: `tl-${Date.now()}-b`,
        stepNumber: 5,
        status: 'BIDDING_OPEN' as const,
        title: 'Contractor Bidding Opened',
        description: `Quotations invited until ${input.biddingDeadline}.`,
        actorName: authority.name,
        actorRole: authority.role,
        timestamp: now,
      });
    }

    const updated: Complaint = {
      ...current,
      verifiedSeverity: input.verifiedSeverity,
      estimatedCostINR: input.estimatedCostINR,
      biddingDeadline: input.biddingDeadline,
      status: nextStatus,
      timelineHistory: newEvents,
      updatedAt: now,
    };

    const next = [...list];
    next[index] = updated;
    storageClient.saveComplaints(next);

    appendLog({
      actorId: authority.id,
      actorName: authority.name,
      actorRole: authority.role,
      action: input.openBiddingImmediately
        ? 'VERIFY_AND_OPEN_BIDDING'
        : 'VERIFY_COMPLAINT',
      targetType: 'COMPLAINT',
      targetId: complaintId,
      details: `Classified ${input.verifiedSeverity}; budget ₹${input.estimatedCostINR.toLocaleString('en-IN')}.`,
    });

    pushNotification({
      targetRole: 'CITIZEN',
      targetUserId: current.citizenId,
      title: `Complaint ${complaintId} Verified`,
      message: input.openBiddingImmediately
        ? `Approved and opened for contractor quotations (Est. ₹${input.estimatedCostINR.toLocaleString('en-IN')}).`
        : `Approved with ${input.verifiedSeverity} severity classification.`,
      complaintId,
      type: 'success',
    });

    if (input.openBiddingImmediately) {
      pushNotification({
        targetRole: 'CONTRACTOR',
        title: 'New Repair Tender Open for Bidding',
        message: `${complaintId} (${current.roadName}) opened with ₹${input.estimatedCostINR.toLocaleString('en-IN')} estimate.`,
        complaintId,
        type: 'info',
      });
    }

    return updated;
  },

  async openBiddingForVerified(
    authority: User,
    complaintId: string,
    biddingDeadline: string
  ): Promise<Complaint> {
    if (authority.role !== 'AUTHORITY' && authority.role !== 'ADMIN') {
      throw new Error('Unauthorized action.');
    }
    const list = storageClient.getComplaints();
    const index = list.findIndex((c) => c.id === complaintId);
    if (index === -1) throw new Error('Complaint not found.');

    const current = list[index];
    const now = new Date().toISOString();
    const updated: Complaint = {
      ...current,
      status: 'BIDDING_OPEN',
      biddingDeadline,
      timelineHistory: [
        ...current.timelineHistory,
        {
          id: `tl-${Date.now()}`,
          stepNumber: 5,
          status: 'BIDDING_OPEN',
          title: 'Contractor Bidding Opened',
          description: `Tender open for verified contractors until ${biddingDeadline}.`,
          actorName: authority.name,
          actorRole: authority.role,
          timestamp: now,
        },
      ],
      updatedAt: now,
    };

    const next = [...list];
    next[index] = updated;
    storageClient.saveComplaints(next);

    pushNotification({
      targetRole: 'CONTRACTOR',
      title: 'New Repair Tender Open',
      message: `${complaintId} on ${current.roadName} is now accepting quotations.`,
      complaintId,
      type: 'info',
    });

    return updated;
  },

  async rejectComplaint(
    authority: User,
    complaintId: string,
    reason: string
  ): Promise<Complaint> {
    if (authority.role !== 'AUTHORITY' && authority.role !== 'ADMIN') {
      throw new Error('Only Authority or Admin can reject a complaint.');
    }
    if (!reason.trim()) {
      throw new Error('A rejection reason must be provided.');
    }

    const list = storageClient.getComplaints();
    const index = list.findIndex((c) => c.id === complaintId);
    if (index === -1) throw new Error('Complaint not found.');

    const current = list[index];
    const now = new Date().toISOString();
    const updated: Complaint = {
      ...current,
      status: 'REJECTED',
      rejectionReason: reason.trim(),
      timelineHistory: [
        ...current.timelineHistory,
        {
          id: `tl-${Date.now()}`,
          stepNumber: 3,
          status: 'REJECTED',
          title: 'Complaint Rejected',
          description: reason.trim(),
          actorName: authority.name,
          actorRole: authority.role,
          timestamp: now,
        },
      ],
      updatedAt: now,
    };

    const next = [...list];
    next[index] = updated;
    storageClient.saveComplaints(next);

    appendLog({
      actorId: authority.id,
      actorName: authority.name,
      actorRole: authority.role,
      action: 'REJECT_COMPLAINT',
      targetType: 'COMPLAINT',
      targetId: complaintId,
      details: `Rejected: ${reason.trim()}`,
    });

    pushNotification({
      targetRole: 'CITIZEN',
      targetUserId: current.citizenId,
      title: `Complaint ${complaintId} Closed`,
      message: `Marked as rejected: ${reason.trim()}`,
      complaintId,
      type: 'danger',
    });

    return updated;
  },

  async escalateComplaint(
    actor: User,
    complaintId: string,
    escalatedTo: string,
    reason: string
  ): Promise<Complaint> {
    if (actor.role !== 'AUTHORITY' && actor.role !== 'ADMIN') {
      throw new Error('Unauthorized escalation attempt.');
    }
    const list = storageClient.getComplaints();
    const index = list.findIndex((c) => c.id === complaintId);
    if (index === -1) throw new Error('Complaint not found.');

    const current = list[index];
    const now = new Date().toISOString();
    const updated: Complaint = {
      ...current,
      status: 'ESCALATED',
      escalatedTo: escalatedTo.trim(),
      escalationReason: reason.trim(),
      timelineHistory: [
        ...current.timelineHistory,
        {
          id: `tl-${Date.now()}`,
          stepNumber: 12,
          status: 'ESCALATED',
          title: `Escalated to ${escalatedTo.trim()}`,
          description: reason.trim(),
          actorName: actor.name,
          actorRole: actor.role,
          timestamp: now,
        },
      ],
      updatedAt: now,
    };

    const next = [...list];
    next[index] = updated;
    storageClient.saveComplaints(next);

    appendLog({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'ESCALATE_COMPLAINT',
      targetType: 'COMPLAINT',
      targetId: complaintId,
      details: `Escalated to ${escalatedTo.trim()}: ${reason.trim()}`,
    });

    pushNotification({
      targetRole: 'ADMIN',
      title: `Escalation Raised: ${complaintId}`,
      message: `Escalated to ${escalatedTo.trim()} — ${reason.trim()}`,
      complaintId,
      type: 'danger',
    });

    return updated;
  },

  async awardContractor(
    actor: User,
    complaintId: string,
    quotationId: string
  ): Promise<Complaint> {
    if (actor.role !== 'AUTHORITY' && actor.role !== 'ADMIN') {
      throw new Error(
        'Only authorized Panchayat Authorities or Administrators can award contractors.'
      );
    }

    const complaints = storageClient.getComplaints();
    const quotations = storageClient.getQuotations();
    const cIndex = complaints.findIndex((c) => c.id === complaintId);
    const chosenQuote = quotations.find(
      (q) => q.id === quotationId && q.complaintId === complaintId
    );

    if (cIndex === -1 || !chosenQuote) {
      throw new Error('Complaint or quotation record not found.');
    }

    const now = new Date().toISOString();
    const updatedQuotations = quotations.map((q) => {
      if (q.complaintId !== complaintId) return q;
      return {
        ...q,
        status:
          q.id === quotationId
            ? ('SELECTED' as const)
            : ('NOT_SELECTED' as const),
      };
    });
    storageClient.saveQuotations(updatedQuotations);

    const current = complaints[cIndex];
    const updatedComplaint: Complaint = {
      ...current,
      status: 'CONTRACTOR_ASSIGNED',
      assignedContractorId: chosenQuote.contractorId,
      assignedContractorName: chosenQuote.contractorName,
      awardedQuotationId: chosenQuote.id,
      awardedAmountINR: chosenQuote.amountINR,
      timelineHistory: [
        ...current.timelineHistory,
        {
          id: `tl-${Date.now()}`,
          stepNumber: 6,
          status: 'CONTRACTOR_ASSIGNED',
          title: `Awarded to ${chosenQuote.contractorName}`,
          description: `Selected quotation of ₹${chosenQuote.amountINR.toLocaleString('en-IN')} (${chosenQuote.estimatedDays} days).`,
          actorName: actor.name,
          actorRole: actor.role,
          timestamp: now,
        },
      ],
      updatedAt: now,
    };

    const next = [...complaints];
    next[cIndex] = updatedComplaint;
    storageClient.saveComplaints(next);

    appendLog({
      actorId: actor.id,
      actorName: actor.name,
      actorRole: actor.role,
      action: 'AWARD_CONTRACTOR',
      targetType: 'QUOTATION',
      targetId: chosenQuote.id,
      details: `Awarded ${complaintId} to ${chosenQuote.contractorName} at ₹${chosenQuote.amountINR.toLocaleString('en-IN')}.`,
    });

    pushNotification({
      targetRole: 'CONTRACTOR',
      targetUserId: chosenQuote.contractorId,
      title: `Contract Awarded: ${complaintId}`,
      message: `Your quotation of ₹${chosenQuote.amountINR.toLocaleString('en-IN')} for ${current.roadName} was approved.`,
      complaintId,
      type: 'success',
    });

    pushNotification({
      targetRole: 'CITIZEN',
      targetUserId: current.citizenId,
      title: `Contractor Assigned to ${complaintId}`,
      message: `${chosenQuote.contractorName} has been assigned to repair ${current.roadName}.`,
      complaintId,
      type: 'info',
    });

    return updatedComplaint;
  },

  async logRepairProgress(
    contractor: User,
    complaintId: string,
    stage: 'BEFORE_REPAIR' | 'WORK_IN_PROGRESS' | 'COMPLETED_WORK',
    description: string,
    photos: string[]
  ): Promise<Complaint> {
    if (contractor.role !== 'CONTRACTOR' && contractor.role !== 'ADMIN') {
      throw new Error('Only the assigned contractor can upload repair progress.');
    }

    const list = storageClient.getComplaints();
    const index = list.findIndex((c) => c.id === complaintId);
    if (index === -1) throw new Error('Complaint not found.');

    const current = list[index];
    if (
      contractor.role === 'CONTRACTOR' &&
      current.assignedContractorId !== contractor.id
    ) {
      throw new Error('You are not assigned to this repair project.');
    }

    const now = new Date().toISOString();
    const beforePhotos =
      stage === 'BEFORE_REPAIR'
        ? [...current.beforePhotos, ...photos]
        : current.beforePhotos;
    const wipPhotos =
      stage === 'WORK_IN_PROGRESS'
        ? [...current.wipPhotos, ...photos]
        : current.wipPhotos;
    const completedPhotos =
      stage === 'COMPLETED_WORK'
        ? [...current.completedPhotos, ...photos]
        : current.completedPhotos;

    const stageLabel =
      stage === 'BEFORE_REPAIR'
        ? 'Before-Repair Site Log'
        : stage === 'WORK_IN_PROGRESS'
          ? 'Work-In-Progress Update'
          : 'Completed Work Evidence Uploaded';

    const shouldAdvanceToWip =
      current.status === 'CONTRACTOR_ASSIGNED' || current.status === 'REOPENED';

    const updated: Complaint = {
      ...current,
      status: shouldAdvanceToWip ? 'WORK_IN_PROGRESS' : current.status,
      beforePhotos,
      wipPhotos,
      completedPhotos,
      progressUpdates: [
        ...current.progressUpdates,
        {
          id: `pu-${Date.now()}`,
          stage,
          description: description.trim(),
          photos,
          actorName: contractor.name,
          timestamp: now,
        },
      ],
      timelineHistory: shouldAdvanceToWip
        ? [
            ...current.timelineHistory,
            {
              id: `tl-${Date.now()}`,
              stepNumber: 7,
              status: 'WORK_IN_PROGRESS',
              title: stageLabel,
              description: description.trim(),
              actorName: contractor.name,
              actorRole: contractor.role,
              timestamp: now,
            },
          ]
        : current.timelineHistory,
      updatedAt: now,
    };

    const next = [...list];
    next[index] = updated;
    storageClient.saveComplaints(next);

    appendLog({
      actorId: contractor.id,
      actorName: contractor.name,
      actorRole: contractor.role,
      action: `LOG_${stage}`,
      targetType: 'COMPLAINT',
      targetId: complaintId,
      details: description.trim(),
    });

    return updated;
  },

  async submitCompletionReport(
    contractor: User,
    complaintId: string,
    completionNotes: string,
    finalPhotos: string[]
  ): Promise<Complaint> {
    if (contractor.role !== 'CONTRACTOR' && contractor.role !== 'ADMIN') {
      throw new Error('Unauthorized.');
    }
    const list = storageClient.getComplaints();
    const index = list.findIndex((c) => c.id === complaintId);
    if (index === -1) throw new Error('Complaint not found.');

    const current = list[index];
    if (
      contractor.role === 'CONTRACTOR' &&
      current.assignedContractorId !== contractor.id
    ) {
      throw new Error('You are not assigned to this project.');
    }

    const now = new Date().toISOString();
    const mergedCompleted = [...current.completedPhotos, ...finalPhotos];
    if (mergedCompleted.length === 0) {
      throw new Error('Please upload at least one completed-work photograph.');
    }

    const updated: Complaint = {
      ...current,
      status: 'PENDING_FINAL_INSPECTION',
      completedPhotos: mergedCompleted,
      completionReportNotes: completionNotes.trim(),
      completionSubmittedAt: now,
      progressUpdates: [
        ...current.progressUpdates,
        {
          id: `pu-${Date.now()}`,
          stage: 'COMPLETED_WORK',
          description: completionNotes.trim(),
          photos: finalPhotos,
          actorName: contractor.name,
          timestamp: now,
        },
      ],
      timelineHistory: [
        ...current.timelineHistory,
        {
          id: `tl-${Date.now()}`,
          stepNumber: 8,
          status: 'PENDING_FINAL_INSPECTION',
          title: 'Completion Report Submitted',
          description: completionNotes.trim(),
          actorName: contractor.name,
          actorRole: contractor.role,
          timestamp: now,
        },
      ],
      updatedAt: now,
    };

    const next = [...list];
    next[index] = updated;
    storageClient.saveComplaints(next);

    appendLog({
      actorId: contractor.id,
      actorName: contractor.name,
      actorRole: contractor.role,
      action: 'SUBMIT_COMPLETION_REPORT',
      targetType: 'COMPLAINT',
      targetId: complaintId,
      details: completionNotes.trim(),
    });

    pushNotification({
      targetRole: 'AUTHORITY',
      title: `Final Inspection Requested: ${complaintId}`,
      message: `${contractor.name} submitted completion photos for ${current.roadName}.`,
      complaintId,
      type: 'info',
    });

    return updated;
  },

  async verifyCompletedWork(
    authority: User,
    complaintId: string
  ): Promise<Complaint> {
    if (authority.role !== 'AUTHORITY' && authority.role !== 'ADMIN') {
      throw new Error('Only Authority or Admin can certify completed repairs.');
    }

    const list = storageClient.getComplaints();
    const index = list.findIndex((c) => c.id === complaintId);
    if (index === -1) throw new Error('Complaint not found.');

    const current = list[index];
    const now = new Date().toISOString();
    const updated: Complaint = {
      ...current,
      status: 'COMPLETED',
      verifiedCompletedAt: now,
      reopenReason: undefined,
      timelineHistory: [
        ...current.timelineHistory,
        {
          id: `tl-${Date.now()}`,
          stepNumber: 9,
          status: 'COMPLETED',
          title: 'Final Inspection Verified & Published',
          description:
            'Panchayat Authority certified repair quality and published update for citizen review.',
          actorName: authority.name,
          actorRole: authority.role,
          timestamp: now,
        },
      ],
      updatedAt: now,
    };

    const next = [...list];
    next[index] = updated;
    storageClient.saveComplaints(next);

    // Increment contractor's completed count
    if (current.assignedContractorId) {
      const users = storageClient.getUsers();
      const uIndex = users.findIndex(
        (u) => u.id === current.assignedContractorId
      );
      if (uIndex !== -1 && users[uIndex].firmDetails) {
        users[uIndex] = {
          ...users[uIndex],
          firmDetails: {
            ...users[uIndex].firmDetails!,
            completedProjectsCount:
              users[uIndex].firmDetails!.completedProjectsCount + 1,
          },
        };
        storageClient.saveUsers(users);
      }
    }

    appendLog({
      actorId: authority.id,
      actorName: authority.name,
      actorRole: authority.role,
      action: 'VERIFY_COMPLETED_REPAIR',
      targetType: 'COMPLAINT',
      targetId: complaintId,
      details: `Certified repair quality and published ${complaintId}.`,
    });

    pushNotification({
      targetRole: 'CITIZEN',
      targetUserId: current.citizenId,
      title: `Repair Completed: ${complaintId}`,
      message: `${current.roadName} repair is verified. Please rate the repair quality.`,
      complaintId,
      type: 'success',
    });

    return updated;
  },

  async reopenRepair(
    authority: User,
    complaintId: string,
    reason: string
  ): Promise<Complaint> {
    if (authority.role !== 'AUTHORITY' && authority.role !== 'ADMIN') {
      throw new Error('Unauthorized.');
    }
    if (!reason.trim()) {
      throw new Error('Please enter a reason for reopening the repair.');
    }

    const list = storageClient.getComplaints();
    const index = list.findIndex((c) => c.id === complaintId);
    if (index === -1) throw new Error('Complaint not found.');

    const current = list[index];
    const now = new Date().toISOString();
    const updated: Complaint = {
      ...current,
      status: 'REOPENED',
      reopenReason: reason.trim(),
      timelineHistory: [
        ...current.timelineHistory,
        {
          id: `tl-${Date.now()}`,
          stepNumber: 9,
          status: 'REOPENED',
          title: 'Repair Reopened for Remediation',
          description: reason.trim(),
          actorName: authority.name,
          actorRole: authority.role,
          timestamp: now,
        },
      ],
      updatedAt: now,
    };

    const next = [...list];
    next[index] = updated;
    storageClient.saveComplaints(next);

    appendLog({
      actorId: authority.id,
      actorName: authority.name,
      actorRole: authority.role,
      action: 'REOPEN_REPAIR',
      targetType: 'COMPLAINT',
      targetId: complaintId,
      details: reason.trim(),
    });

    if (current.assignedContractorId) {
      pushNotification({
        targetRole: 'CONTRACTOR',
        targetUserId: current.assignedContractorId,
        title: `Repair Reopened: ${complaintId}`,
        message: `Remediation required on ${current.roadName}: ${reason.trim()}`,
        complaintId,
        type: 'danger',
      });
    }

    return updated;
  },

  async submitFeedback(
    citizen: User,
    complaintId: string,
    rating: number,
    comment: string
  ): Promise<Complaint> {
    const list = storageClient.getComplaints();
    const index = list.findIndex((c) => c.id === complaintId);
    if (index === -1) throw new Error('Complaint not found.');

    const current = list[index];
    if (current.status !== 'COMPLETED') {
      throw new Error('Feedback can only be submitted after repair completion.');
    }

    const now = new Date().toISOString();
    const feedback: CitizenFeedback = {
      id: `fb-${Date.now()}`,
      complaintId,
      citizenId: citizen.id,
      citizenName: citizen.name,
      rating,
      comment: comment.trim(),
      submittedAt: now,
    };

    const updated: Complaint = {
      ...current,
      feedback,
      timelineHistory: [
        ...current.timelineHistory,
        {
          id: `tl-${Date.now()}`,
          stepNumber: 11,
          status: 'COMPLETED',
          title: `Citizen Feedback Submitted (${rating}/5)`,
          description: comment.trim(),
          actorName: citizen.name,
          actorRole: citizen.role,
          timestamp: now,
        },
      ],
      updatedAt: now,
    };

    const next = [...list];
    next[index] = updated;
    storageClient.saveComplaints(next);

    // Update contractor average rating
    if (current.assignedContractorId) {
      const ratedForContractor = next.filter(
        (c) => c.assignedContractorId === current.assignedContractorId && c.feedback
      );
      if (ratedForContractor.length > 0) {
        const avg =
          ratedForContractor.reduce((sum, c) => sum + (c.feedback?.rating || 0), 0) /
          ratedForContractor.length;
        const users = storageClient.getUsers();
        const uIndex = users.findIndex(
          (u) => u.id === current.assignedContractorId
        );
        if (uIndex !== -1 && users[uIndex].firmDetails) {
          users[uIndex] = {
            ...users[uIndex],
            firmDetails: {
              ...users[uIndex].firmDetails!,
              averageRating: Number(avg.toFixed(1)),
            },
          };
          storageClient.saveUsers(users);
        }
      }
    }

    appendLog({
      actorId: citizen.id,
      actorName: citizen.name,
      actorRole: citizen.role,
      action: 'SUBMIT_FEEDBACK',
      targetType: 'COMPLAINT',
      targetId: complaintId,
      details: `Rated ${rating}/5 stars.`,
    });

    return updated;
  },

  async resolveEscalation(
    admin: User,
    complaintId: string,
    outcome: 'RETURN_TO_BIDDING' | 'MARK_COMPLETED',
    resolutionNotes: string
  ): Promise<Complaint> {
    if (admin.role !== 'ADMIN') {
      throw new Error('Only District Administrators can resolve escalated complaints.');
    }
    const list = storageClient.getComplaints();
    const index = list.findIndex((c) => c.id === complaintId);
    if (index === -1) throw new Error('Complaint not found.');

    const current = list[index];
    const now = new Date().toISOString();
    const nextStatus =
      outcome === 'RETURN_TO_BIDDING' ? 'BIDDING_OPEN' : 'COMPLETED';

    const updated: Complaint = {
      ...current,
      status: nextStatus,
      biddingDeadline:
        outcome === 'RETURN_TO_BIDDING'
          ? current.biddingDeadline || '2026-12-25'
          : current.biddingDeadline,
      verifiedCompletedAt:
        outcome === 'MARK_COMPLETED' ? now : current.verifiedCompletedAt,
      timelineHistory: [
        ...current.timelineHistory,
        {
          id: `tl-${Date.now()}`,
          stepNumber: outcome === 'RETURN_TO_BIDDING' ? 5 : 10,
          status: nextStatus,
          title:
            outcome === 'RETURN_TO_BIDDING'
              ? 'District Admin Approved & Returned to Tender'
              : 'District PWD Intervention Completed',
          description: resolutionNotes.trim(),
          actorName: admin.name,
          actorRole: admin.role,
          timestamp: now,
        },
      ],
      updatedAt: now,
    };

    const next = [...list];
    next[index] = updated;
    storageClient.saveComplaints(next);

    appendLog({
      actorId: admin.id,
      actorName: admin.name,
      actorRole: admin.role,
      action: `RESOLVE_ESCALATION_${outcome}`,
      targetType: 'COMPLAINT',
      targetId: complaintId,
      details: resolutionNotes.trim(),
    });

    pushNotification({
      targetRole: 'AUTHORITY',
      title: `Escalation Updated: ${complaintId}`,
      message: resolutionNotes.trim(),
      complaintId,
      type: 'info',
    });

    return updated;
  },
};

