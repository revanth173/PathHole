import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { UserRole } from '../types';
import { ROLE_HOME_ROUTES, ROLE_LABELS } from '../utils/statusConfig';

interface ProtectedRouteProps {
  allowedRoles: UserRole[];
  children: React.ReactNode;
}

export function ProtectedRoute({
  allowedRoles,
  children,
}: ProtectedRouteProps) {
  const { currentUser, loading } = useApp();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F7FA] text-sm text-slate-600">
        Loading workspace...
      </div>
    );
  }

  if (!currentUser) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (!allowedRoles.includes(currentUser.role)) {
    return (
      <div className="min-h-screen bg-[#F5F7FA] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-lg p-7 text-center space-y-4">
          <div className="w-12 h-12 rounded-lg bg-red-50 text-red-700 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-bold text-slate-900">
            Access Restricted
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Your signed-in role (<strong>{ROLE_LABELS[currentUser.role]}</strong>)
            does not have permission to open this workspace route.
          </p>
          <div className="pt-2">
            <Link
              to={ROLE_HOME_ROUTES[currentUser.role]}
              className="inline-flex items-center px-4 py-2 rounded-lg bg-[#142B49] text-white text-sm font-medium hover:bg-[#0F2138]"
            >
              Return to My Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
