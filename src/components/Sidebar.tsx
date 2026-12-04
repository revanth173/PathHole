import {
  ClipboardCheck,
  FilePlus2,
  Gavel,
  Globe,
  Hammer,
  LayoutDashboard,
  LogOut,
  ShieldAlert,
  UserCog,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { UserRole } from '../types';
import { ROLE_LABELS } from '../utils/statusConfig';

interface NavItem {
  label: string;
  to: string;
  icon: typeof LayoutDashboard;
}

const ROLE_NAV_ITEMS: Record<UserRole, NavItem[]> = {
  CITIZEN: [
    { label: 'My Dashboard', to: '/citizen', icon: LayoutDashboard },
    { label: 'Report Pothole', to: '/citizen/report', icon: FilePlus2 },
    { label: 'Public Transparency', to: '/transparency', icon: Globe },
    { label: 'Profile & Settings', to: '/profile', icon: UserCog },
  ],
  AUTHORITY: [
    { label: 'Authority Overview', to: '/authority', icon: LayoutDashboard },
    { label: 'Verify Complaints', to: '/authority/verify', icon: ClipboardCheck },
    { label: 'Contractor Bidding', to: '/authority/bidding', icon: Gavel },
    { label: 'Repair Inspections', to: '/authority/repairs', icon: Hammer },
    { label: 'Public Transparency', to: '/transparency', icon: Globe },
    { label: 'Profile & Settings', to: '/profile', icon: UserCog },
  ],
  CONTRACTOR: [
    { label: 'Contractor Hub', to: '/contractor', icon: LayoutDashboard },
    { label: 'Repair Execution', to: '/contractor/repairs', icon: Hammer },
    { label: 'Public Transparency', to: '/transparency', icon: Globe },
    { label: 'Profile & Settings', to: '/profile', icon: UserCog },
  ],
  ADMIN: [
    { label: 'Admin Governance', to: '/admin', icon: ShieldAlert },
    { label: 'Verify Complaints', to: '/authority/verify', icon: ClipboardCheck },
    { label: 'Contractor Bidding', to: '/authority/bidding', icon: Gavel },
    { label: 'Public Transparency', to: '/transparency', icon: Globe },
    { label: 'Profile & Settings', to: '/profile', icon: UserCog },
  ],
};

interface SidebarProps {
  openMobile: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ openMobile, onCloseMobile }: SidebarProps) {
  const { currentUser, logout } = useApp();
  const location = useLocation();
  const navigate = useNavigate();

  if (!currentUser) return null;

  const items = ROLE_NAV_ITEMS[currentUser.role];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const content = (
    <div className="h-full flex flex-col bg-[#142B49] text-white w-64">
      <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
        <Link
          to="/"
          onClick={onCloseMobile}
          className="font-display text-lg font-bold tracking-tight text-white"
        >
          ROADCARE
        </Link>
      </div>

      <div className="px-5 py-4 border-b border-white/10">
        <p className="text-xs font-medium text-amber-300">
          {ROLE_LABELS[currentUser.role]}
        </p>
        <p className="mt-0.5 text-sm font-semibold text-white truncate">
          {currentUser.name}
        </p>
        <p className="text-xs text-slate-300 truncate">
          {currentUser.villageOrJurisdiction}
        </p>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive =
            location.pathname === item.to ||
            (item.to !== '/citizen' &&
              item.to !== '/authority' &&
              item.to !== '/contractor' &&
              item.to !== '/admin' &&
              location.pathname.startsWith(`${item.to}/`));

          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={onCloseMobile}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-white/15 text-white'
                  : 'text-slate-300 hover:bg-white/8 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0">{content}</aside>
      {openMobile && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
