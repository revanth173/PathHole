import { Quotation, User } from '../types';
import { appendLog, pushNotification, storageClient } from './storageClient';

export interface SubmitQuotationInput {
  complaintId: string;
  amountINR: number;
  estimatedDays: number;
  warrantyMonths: number;
  methodologyNotes: string;
}

export const quotationService = {
  async listAllQuotations(): Promise<Quotation[]> {
    return storageClient.getQuotations();
  },

  async listByComplaint(complaintId: string): Promise<Quotation[]> {
    return storageClient
      .getQuotations()
      .filter((q) => q.complaintId === complaintId)
      .sort((a, b) => a.amountINR - b.amountINR);
  },

  async listByContractor(contractorId: string): Promise<Quotation[]> {
    return storageClient
      .getQuotations()
      .filter((q) => q.contractorId === contractorId)
      .sort(
        (a, b) =>
          new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
      );
  },

  async submitQuotation(
    contractor: User,
    input: SubmitQuotationInput
  ): Promise<Quotation> {
    if (contractor.role !== 'CONTRACTOR') {
      throw new Error('Only verified contractors can submit quotations.');
    }
    if (contractor.status !== 'ACTIVE') {
      throw new Error(
        'Your contractor account must be verified by an Administrator before submitting quotations.'
      );
    }

    const complaints = storageClient.getComplaints();
    const target = complaints.find((c) => c.id === input.complaintId);
    if (!target || target.status !== 'BIDDING_OPEN') {
      throw new Error('Bidding is not currently open for this complaint.');
    }

    const existing = storageClient.getQuotations();
    const alreadySubmitted = existing.some(
      (q) =>
        q.complaintId === input.complaintId && q.contractorId === contractor.id
    );
    if (alreadySubmitted) {
      throw new Error(
        'Your firm has already submitted a quotation for this repair tender.'
      );
    }

    const newQuote: Quotation = {
      id: `qt-${Date.now()}`,
      complaintId: input.complaintId,
      contractorId: contractor.id,
      contractorName: contractor.firmDetails?.companyName || contractor.name,
      contractorRating: contractor.firmDetails?.averageRating || 4.2,
      contractorCompletedJobs:
        contractor.firmDetails?.completedProjectsCount || 0,
      amountINR: input.amountINR,
      estimatedDays: input.estimatedDays,
      warrantyMonths: input.warrantyMonths,
      methodologyNotes: input.methodologyNotes.trim(),
      status: 'PENDING',
      submittedAt: new Date().toISOString(),
    };

    storageClient.saveQuotations([newQuote, ...existing]);

    appendLog({
      actorId: contractor.id,
      actorName: contractor.name,
      actorRole: contractor.role,
      action: 'SUBMIT_QUOTATION',
      targetType: 'QUOTATION',
      targetId: newQuote.id,
      details: `Bid ₹${input.amountINR.toLocaleString('en-IN')} (${input.estimatedDays} days) for ${input.complaintId}.`,
    });

    pushNotification({
      targetRole: 'AUTHORITY',
      title: `New Quotation Received (${input.complaintId})`,
      message: `${newQuote.contractorName} quoted ₹${input.amountINR.toLocaleString('en-IN')} (${input.estimatedDays} days).`,
      complaintId: input.complaintId,
      type: 'info',
    });

    return newQuote;
  },
};
