import { AccountStatus, ActivityLog, User, UserRole } from '../types';
import { appendLog, pushNotification, storageClient } from './storageClient';

export const adminService = {
  async listUsers(): Promise<User[]> {
    return storageClient.getUsers();
  },

  async updateUserStatus(
    admin: User,
    targetUserId: string,
    status: AccountStatus
  ): Promise<User> {
    if (admin.role !== 'ADMIN') {
      throw new Error('Only Administrators can modify account verification or status.');
    }
    const users = storageClient.getUsers();
    const index = users.findIndex((u) => u.id === targetUserId);
    if (index === -1) throw new Error('User not found.');

    const updated: User = { ...users[index], status };
    const next = [...users];
    next[index] = updated;
    storageClient.saveUsers(next);

    appendLog({
      actorId: admin.id,
      actorName: admin.name,
      actorRole: admin.role,
      action: `SET_USER_STATUS_${status}`,
      targetType: 'USER',
      targetId: targetUserId,
      details: `Updated ${updated.name} (${updated.role}) status to ${status}.`,
    });

    pushNotification({
      targetRole: updated.role,
      targetUserId: updated.id,
      title:
        status === 'ACTIVE'
          ? 'Account Verified & Activated'
          : 'Account Status Updated',
      message:
        status === 'ACTIVE'
          ? 'Your account has been verified by the District Administrator.'
          : `Your account status was changed to ${status}.`,
      type: status === 'ACTIVE' ? 'success' : 'warning',
    });

    return updated;
  },

  async updateUserRole(
    admin: User,
    targetUserId: string,
    role: UserRole
  ): Promise<User> {
    if (admin.role !== 'ADMIN') {
      throw new Error('Only Administrators can change account permissions.');
    }
    const users = storageClient.getUsers();
    const index = users.findIndex((u) => u.id === targetUserId);
    if (index === -1) throw new Error('User not found.');

    const updated: User = { ...users[index], role };
    const next = [...users];
    next[index] = updated;
    storageClient.saveUsers(next);

    appendLog({
      actorId: admin.id,
      actorName: admin.name,
      actorRole: admin.role,
      action: 'CHANGE_USER_ROLE',
      targetType: 'USER',
      targetId: targetUserId,
      details: `Updated ${updated.name} role permissions to ${role}.`,
    });

    return updated;
  },

  async resolveDuplicateFlag(
    admin: User,
    complaintId: string,
    action: 'CLEAR_FLAG' | 'MARK_DUPLICATE_REJECT'
  ): Promise<void> {
    if (admin.role !== 'ADMIN') {
      throw new Error('Only Administrators can resolve duplicate flags.');
    }
    const complaints = storageClient.getComplaints();
    const index = complaints.findIndex((c) => c.id === complaintId);
    if (index === -1) throw new Error('Complaint not found.');

    const current = complaints[index];
    const now = new Date().toISOString();
    const updated =
      action === 'CLEAR_FLAG'
        ? { ...current, duplicateFlag: false, updatedAt: now }
        : {
            ...current,
            duplicateFlag: false,
            status: 'REJECTED' as const,
            rejectionReason:
              'Merged and closed as duplicate of existing report in proximity cluster.',
            timelineHistory: [
              ...current.timelineHistory,
              {
                id: `tl-${Date.now()}`,
                stepNumber: 3,
                status: 'REJECTED' as const,
                title: 'Closed as Duplicate Report',
                description:
                  'Admin confirmed duplicate proximity report and linked to primary ticket.',
                actorName: admin.name,
                actorRole: admin.role,
                timestamp: now,
              },
            ],
            updatedAt: now,
          };

    const next = [...complaints];
    next[index] = updated;
    storageClient.saveComplaints(next);

    appendLog({
      actorId: admin.id,
      actorName: admin.name,
      actorRole: admin.role,
      action:
        action === 'CLEAR_FLAG' ? 'CLEAR_DUPLICATE_FLAG' : 'REJECT_DUPLICATE',
      targetType: 'COMPLAINT',
      targetId: complaintId,
      details:
        action === 'CLEAR_FLAG'
          ? 'Verified complaint as distinct incident and cleared duplicate warning.'
          : 'Closed complaint as duplicate report.',
    });
  },

  async listActivityLogs(): Promise<ActivityLog[]> {
    return storageClient.getLogs();
  },
};
