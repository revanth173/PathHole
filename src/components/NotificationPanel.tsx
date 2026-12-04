import { Bell, CheckCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { notificationService } from '../services/notificationService';
import { formatDateTime } from '../utils/formatters';

interface NotificationPanelProps {
  open: boolean;
  onClose: () => void;
}

export function NotificationPanel({ open, onClose }: NotificationPanelProps) {
  const { currentUser, notifications, refreshData } = useApp();
  const navigate = useNavigate();

  if (!open || !currentUser) return null;

  const handleMarkAll = async () => {
    await notificationService.markAllAsRead(currentUser);
    await refreshData();
  };

  const handleItemClick = async (id: string, complaintId?: string) => {
    await notificationService.markAsRead(id);
    await refreshData();
    onClose();
    if (complaintId) {
      navigate(`/complaints/${complaintId}`);
    }
  };

  return (
    <div className="absolute right-0 top-12 w-80 sm:w-96 bg-white border border-slate-200 rounded-lg shadow-lg z-40 overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-[#142B49]" />
          <span className="text-xs font-semibold text-slate-900">
            Notifications ({notifications.filter((n) => !n.read).length} unread)
          </span>
        </div>
        {notifications.some((n) => !n.read) && (
          <button
            type="button"
            onClick={handleMarkAll}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#142B49] hover:text-[#F59E0B]"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            Mark all read
          </button>
        )}
      </div>

      <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
        {notifications.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">
            No notifications for your role yet.
          </div>
        ) : (
          notifications.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => handleItemClick(n.id, n.complaintId)}
              className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors ${
                n.read ? 'bg-white' : 'bg-amber-50/40'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900">
                  {n.title}
                </span>
                {!n.read && (
                  <span className="text-[11px] font-medium text-amber-700">
                    New
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                {n.message}
              </p>
              <span className="mt-1 block text-[11px] font-mono text-slate-400 tabular-nums">
                {formatDateTime(n.createdAt)}
              </span>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
