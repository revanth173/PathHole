import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { adminService } from '../services/adminService';
import { authService, LoginPayload, RegisterPayload } from '../services/authService';
import { complaintService } from '../services/complaintService';
import { notificationService } from '../services/notificationService';
import { quotationService } from '../services/quotationService';
import { ensureSeeded, storageClient } from '../services/storageClient';
import {
  ActivityLog,
  AppNotification,
  Complaint,
  Quotation,
  User,
} from '../types';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface AppContextValue {
  currentUser: User | null;
  complaints: Complaint[];
  quotations: Quotation[];
  users: User[];
  notifications: AppNotification[];
  logs: ActivityLog[];
  loading: boolean;
  toasts: ToastMessage[];
  showToast: (message: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;
  refreshData: () => Promise<void>;
  login: (payload: LoginPayload) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  logout: () => void;
  resetDemoData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastMessage['type'] = 'success') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, type, message }]);
      setTimeout(() => {
        dismissToast(id);
      }, 4200);
    },
    [dismissToast]
  );

  const refreshData = useCallback(async () => {
    ensureSeeded();
    const activeUser = authService.getCurrentUser();
    const [allComplaints, allQuotations, allUsers, userNotifs, allLogs] =
      await Promise.all([
        complaintService.listComplaints(),
        quotationService.listAllQuotations(),
        adminService.listUsers(),
        notificationService.listForUser(activeUser),
        adminService.listActivityLogs(),
      ]);

    setCurrentUser(activeUser);
    setComplaints(allComplaints);
    setQuotations(allQuotations);
    setUsers(allUsers);
    setNotifications(userNotifs);
    setLogs(allLogs);
    setLoading(false);
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const login = async (payload: LoginPayload) => {
    const user = await authService.login(payload);
    await refreshData();
    return user;
  };

  const register = async (payload: RegisterPayload) => {
    const user = await authService.register(payload);
    await refreshData();
    return user;
  };

  const logout = () => {
    authService.logout();
    setCurrentUser(null);
    setNotifications([]);
  };

  const resetDemoData = async () => {
    storageClient.resetAllDemoData();
    await refreshData();
    showToast('Demo dataset restored to initial baseline.', 'info');
  };

  return (
    <AppContext.Provider
      value={{
        currentUser,
        complaints,
        quotations,
        users,
        notifications,
        logs,
        loading,
        toasts,
        showToast,
        dismissToast,
        refreshData,
        login,
        register,
        logout,
        resetDemoData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
