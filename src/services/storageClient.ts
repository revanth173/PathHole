import {
  SEED_COMPLAINTS,
  SEED_LOGS,
  SEED_NOTIFICATIONS,
  SEED_QUOTATIONS,
  SEED_USERS,
} from '../data/seedData';
import {
  ActivityLog,
  AppNotification,
  Complaint,
  Quotation,
  User,
} from '../types';

export const STORAGE_KEYS = {
  USERS: 'roadcare_users_v1',
  COMPLAINTS: 'roadcare_complaints_v1',
  QUOTATIONS: 'roadcare_quotations_v1',
  NOTIFICATIONS: 'roadcare_notifications_v1',
  LOGS: 'roadcare_logs_v1',
  SESSION: 'roadcare_session_user_id_v1',
} as const;

export interface DatabaseSnapshot {
  users: User[];
  complaints: Complaint[];
  quotations: Quotation[];
  notifications: AppNotification[];
  logs: ActivityLog[];
}

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(fallback));
      return structuredClone(fallback);
    }
    return JSON.parse(raw) as T;
  } catch {
    return structuredClone(fallback);
  }
}

function safeWrite<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

export function ensureSeeded(): void {
  safeRead<User[]>(STORAGE_KEYS.USERS, SEED_USERS);
  safeRead<Complaint[]>(STORAGE_KEYS.COMPLAINTS, SEED_COMPLAINTS);
  safeRead<Quotation[]>(STORAGE_KEYS.QUOTATIONS, SEED_QUOTATIONS);
  safeRead<AppNotification[]>(STORAGE_KEYS.NOTIFICATIONS, SEED_NOTIFICATIONS);
  safeRead<ActivityLog[]>(STORAGE_KEYS.LOGS, SEED_LOGS);
}

export const storageClient = {
  getUsers: (): User[] => safeRead<User[]>(STORAGE_KEYS.USERS, SEED_USERS),
  saveUsers: (users: User[]) => safeWrite(STORAGE_KEYS.USERS, users),

  getComplaints: (): Complaint[] =>
    safeRead<Complaint[]>(STORAGE_KEYS.COMPLAINTS, SEED_COMPLAINTS),
  saveComplaints: (complaints: Complaint[]) =>
    safeWrite(STORAGE_KEYS.COMPLAINTS, complaints),

  getQuotations: (): Quotation[] =>
    safeRead<Quotation[]>(STORAGE_KEYS.QUOTATIONS, SEED_QUOTATIONS),
  saveQuotations: (quotations: Quotation[]) =>
    safeWrite(STORAGE_KEYS.QUOTATIONS, quotations),

  getNotifications: (): AppNotification[] =>
    safeRead<AppNotification[]>(STORAGE_KEYS.NOTIFICATIONS, SEED_NOTIFICATIONS),
  saveNotifications: (notifications: AppNotification[]) =>
    safeWrite(STORAGE_KEYS.NOTIFICATIONS, notifications),

  getLogs: (): ActivityLog[] =>
    safeRead<ActivityLog[]>(STORAGE_KEYS.LOGS, SEED_LOGS),
  saveLogs: (logs: ActivityLog[]) => safeWrite(STORAGE_KEYS.LOGS, logs),

  getSessionUserId: (): string | null =>
    localStorage.getItem(STORAGE_KEYS.SESSION),
  setSessionUserId: (userId: string | null) => {
    if (userId) {
      localStorage.setItem(STORAGE_KEYS.SESSION, userId);
    } else {
      localStorage.removeItem(STORAGE_KEYS.SESSION);
    }
  },

  resetAllDemoData: (): void => {
    safeWrite(STORAGE_KEYS.USERS, SEED_USERS);
    safeWrite(STORAGE_KEYS.COMPLAINTS, SEED_COMPLAINTS);
    safeWrite(STORAGE_KEYS.QUOTATIONS, SEED_QUOTATIONS);
    safeWrite(STORAGE_KEYS.NOTIFICATIONS, SEED_NOTIFICATIONS);
    safeWrite(STORAGE_KEYS.LOGS, SEED_LOGS);
  },
};

export function appendLog(entry: Omit<ActivityLog, 'id' | 'timestamp'>): void {
  const logs = storageClient.getLogs();
  const next: ActivityLog = {
    ...entry,
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
  };
  storageClient.saveLogs([next, ...logs]);
}

export function pushNotification(
  item: Omit<AppNotification, 'id' | 'read' | 'createdAt'>
): void {
  const list = storageClient.getNotifications();
  const next: AppNotification = {
    ...item,
    id: `nt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    read: false,
    createdAt: new Date().toISOString(),
  };
  storageClient.saveNotifications([next, ...list]);
}
