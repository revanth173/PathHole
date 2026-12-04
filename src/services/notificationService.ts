import { AppNotification, User } from '../types';
import { storageClient } from './storageClient';

export const notificationService = {
  async listForUser(user: User | null): Promise<AppNotification[]> {
    if (!user) return [];
    return storageClient
      .getNotifications()
      .filter(
        (n) =>
          n.targetRole === 'ALL' ||
          (n.targetRole === user.role &&
            (!n.targetUserId || n.targetUserId === user.id))
      )
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  },

  async markAsRead(notificationId: string): Promise<void> {
    const list = storageClient.getNotifications();
    const next = list.map((n) =>
      n.id === notificationId ? { ...n, read: true } : n
    );
    storageClient.saveNotifications(next);
  },

  async markAllAsRead(user: User): Promise<void> {
    const list = storageClient.getNotifications();
    const next = list.map((n) => {
      const matches =
        n.targetRole === 'ALL' ||
        (n.targetRole === user.role &&
          (!n.targetUserId || n.targetUserId === user.id));
      return matches ? { ...n, read: true } : n;
    });
    storageClient.saveNotifications(next);
  },
};
