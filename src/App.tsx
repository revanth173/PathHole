import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { ToastContainer } from './components/ToastContainer';
import { AppProvider } from './context/AppContext';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { AuthorityDashboard } from './pages/authority/AuthorityDashboard';
import { ComplaintVerificationPage } from './pages/authority/ComplaintVerificationPage';
import { ContractorBiddingPage } from './pages/authority/ContractorBiddingPage';
import { CitizenDashboard } from './pages/citizen/CitizenDashboard';
import { ReportPotholePage } from './pages/citizen/ReportPotholePage';
import { ContractorDashboard } from './pages/contractor/ContractorDashboard';
import { RepairProgressPage } from './pages/contractor/RepairProgressPage';
import { LandingPage } from './pages/landing/LandingPage';
import { ComplaintDetailsPage } from './pages/public/ComplaintDetailsPage';
import { PublicTransparencyPage } from './pages/public/PublicTransparencyPage';
import { ProfileSettingsPage } from './pages/shared/ProfileSettingsPage';

function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return null;
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <ScrollManager />
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/transparency" element={<PublicTransparencyPage />} />
          <Route path="/complaints/:id" element={<ComplaintDetailsPage />} />
          <Route path="/track/:id" element={<ComplaintDetailsPage />} />

          {/* Citizen Routes */}
          <Route
            path="/citizen"
            element={
              <ProtectedRoute allowedRoles={['CITIZEN']}>
                <CitizenDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/citizen/report"
            element={
              <ProtectedRoute allowedRoles={['CITIZEN']}>
                <ReportPotholePage />
              </ProtectedRoute>
            }
          />

          {/* Panchayat Authority Routes (Admin also permitted for oversight) */}
          <Route
            path="/authority"
            element={
              <ProtectedRoute allowedRoles={['AUTHORITY', 'ADMIN']}>
                <AuthorityDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/authority/verify"
            element={
              <ProtectedRoute allowedRoles={['AUTHORITY', 'ADMIN']}>
                <ComplaintVerificationPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/authority/verify/:id"
            element={
              <ProtectedRoute allowedRoles={['AUTHORITY', 'ADMIN']}>
                <ComplaintVerificationPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/authority/bidding"
            element={
              <ProtectedRoute allowedRoles={['AUTHORITY', 'ADMIN']}>
                <ContractorBiddingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/authority/bidding/:id"
            element={
              <ProtectedRoute allowedRoles={['AUTHORITY', 'ADMIN']}>
                <ContractorBiddingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/authority/repairs"
            element={
              <ProtectedRoute allowedRoles={['AUTHORITY', 'ADMIN']}>
                <RepairProgressPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/authority/repairs/:id"
            element={
              <ProtectedRoute allowedRoles={['AUTHORITY', 'ADMIN']}>
                <RepairProgressPage />
              </ProtectedRoute>
            }
          />

          {/* Contractor Routes */}
          <Route
            path="/contractor"
            element={
              <ProtectedRoute allowedRoles={['CONTRACTOR']}>
                <ContractorDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/contractor/repairs"
            element={
              <ProtectedRoute allowedRoles={['CONTRACTOR']}>
                <RepairProgressPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/contractor/repairs/:id"
            element={
              <ProtectedRoute allowedRoles={['CONTRACTOR']}>
                <RepairProgressPage />
              </ProtectedRoute>
            }
          />

          {/* Admin Routes */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          {/* Shared Profile Route */}
          <Route
            path="/profile"
            element={
              <ProtectedRoute
                allowedRoles={['CITIZEN', 'AUTHORITY', 'CONTRACTOR', 'ADMIN']}
              >
                <ProfileSettingsPage />
              </ProtectedRoute>
            }
          />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <ToastContainer />
      </BrowserRouter>
    </AppProvider>
  );
}
