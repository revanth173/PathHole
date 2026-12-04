import { User } from '../types';
import { appendLog, pushNotification, storageClient } from './storageClient';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  phone: string;
  villageOrJurisdiction: string;
  accountType: 'CITIZEN' | 'CONTRACTOR';
  companyName?: string;
  licenseNumber?: string;
  specialization?: string;
  yearsExperience?: number;
}

export const authService = {
  async login({ email, password }: LoginPayload): Promise<User> {
    const users = storageClient.getUsers();
    const user = users.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase()
    );
    if (!user || user.password !== password) {
      throw new Error('Invalid email address or password.');
    }
    if (user.status === 'SUSPENDED') {
      throw new Error(
        'This account has been suspended by the District Administrator.'
      );
    }
    storageClient.setSessionUserId(user.id);
    return user;
  },

  async register(payload: RegisterPayload): Promise<User> {
    const users = storageClient.getUsers();
    const exists = users.some(
      (u) => u.email.toLowerCase() === payload.email.trim().toLowerCase()
    );
    if (exists) {
      throw new Error('An account with this email address already exists.');
    }

    // Security guard: Public registration can ONLY create CITIZEN (active) or CONTRACTOR (pending verification).
    const isContractor = payload.accountType === 'CONTRACTOR';
    const newUser: User = {
      id: `usr-${Date.now()}`,
      name: payload.name.trim(),
      email: payload.email.trim().toLowerCase(),
      password: payload.password,
      phone: payload.phone.trim(),
      role: isContractor ? 'CONTRACTOR' : 'CITIZEN',
      status: isContractor ? 'PENDING_APPROVAL' : 'ACTIVE',
      villageOrJurisdiction: payload.villageOrJurisdiction.trim(),
      designation: isContractor
        ? 'Registered Contractor Applicant'
        : 'Registered Citizen',
      firmDetails: isContractor
        ? {
            companyName: payload.companyName?.trim() || payload.name.trim(),
            licenseNumber: payload.licenseNumber?.trim() || 'PENDING-PWD',
            specialization:
              payload.specialization?.trim() || 'General Road Maintenance',
            yearsExperience: payload.yearsExperience || 1,
            serviceDistricts: [payload.villageOrJurisdiction.trim()],
            averageRating: 0,
            completedProjectsCount: 0,
          }
        : undefined,
      notificationPrefs: {
        statusUpdates: true,
        biddingAlerts: isContractor,
        inspectionReminders: true,
      },
      createdAt: new Date().toISOString(),
    };

    storageClient.saveUsers([newUser, ...users]);
    storageClient.setSessionUserId(newUser.id);

    appendLog({
      actorId: newUser.id,
      actorName: newUser.name,
      actorRole: newUser.role,
      action: 'REGISTER_ACCOUNT',
      targetType: 'USER',
      targetId: newUser.id,
      details: isContractor
        ? `Contractor registration submitted for verification (${newUser.firmDetails?.licenseNumber}).`
        : `Citizen account created for ${newUser.villageOrJurisdiction}.`,
    });

    if (isContractor) {
      pushNotification({
        targetRole: 'ADMIN',
        title: 'New Contractor Verification Request',
        message: `${newUser.firmDetails?.companyName} registered and awaits Admin license verification.`,
        type: 'info',
      });
    }

    return newUser;
  },

  getCurrentUser(): User | null {
    const id = storageClient.getSessionUserId();
    if (!id) return null;
    const users = storageClient.getUsers();
    const found = users.find((u) => u.id === id) || null;
    if (found && found.status === 'SUSPENDED') {
      storageClient.setSessionUserId(null);
      return null;
    }
    return found;
  },

  logout(): void {
    storageClient.setSessionUserId(null);
  },

  async updateProfile(
    userId: string,
    updates: Partial<
      Pick<User, 'name' | 'phone' | 'villageOrJurisdiction' | 'designation' | 'notificationPrefs' | 'firmDetails'>
    >
  ): Promise<User> {
    const users = storageClient.getUsers();
    const index = users.findIndex((u) => u.id === userId);
    if (index === -1) throw new Error('User account not found.');

    const updated: User = {
      ...users[index],
      ...updates,
      firmDetails: updates.firmDetails
        ? { ...users[index].firmDetails, ...updates.firmDetails }
        : users[index].firmDetails,
    };
    const next = [...users];
    next[index] = updated;
    storageClient.saveUsers(next);

    appendLog({
      actorId: updated.id,
      actorName: updated.name,
      actorRole: updated.role,
      action: 'UPDATE_PROFILE',
      targetType: 'USER',
      targetId: updated.id,
      details: 'Updated profile details and notification preferences.',
    });

    return updated;
  },
};
