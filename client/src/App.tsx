import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import AppShell from '@/components/layout/AppShell';
import EventModal from '@/components/event/EventModal';
import AdminPanel from '@/components/admin/AdminPanel';
import LoginPage from '@/pages/LoginPage';
import PendingPage from '@/pages/PendingPage';
import ChangePasswordPage from '@/pages/ChangePasswordPage';
import { useUIStore } from '@/store/uiStore';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, token } = useAuthStore();

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  if (!user.is_approved) {
    return <Navigate to="/pending" replace />;
  }

  if (user.must_change_password) {
    return <Navigate to="/change-password" replace />;
  }

  return <>{children}</>;
}

function AuthRoute({ children }: { children: React.ReactNode }) {
  const { user, token } = useAuthStore();

  if (token && user) {
    if (!user.is_approved) {
      return <Navigate to="/pending" replace />;
    }
    if (user.must_change_password) {
      return <Navigate to="/change-password" replace />;
    }
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

function PendingRoute({ children }: { children: React.ReactNode }) {
  const { user, token } = useAuthStore();

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  if (user.is_approved) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

export default function App() {
  const isOpen = useUIStore(s => s.isEventModalOpen);
  const adminPanelOpen = useUIStore(s => s.adminPanelOpen);

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={
            <AuthRoute>
              <LoginPage />
            </AuthRoute>
          }
        />
        <Route
          path="/pending"
          element={
            <PendingRoute>
              <PendingPage />
            </PendingRoute>
          }
        />
        <Route
          path="/change-password"
          element={<ChangePasswordPage />}
        />
        <Route
          path="/*"
          element={
            <ProtectedRoute>
              <AppShell />
              {isOpen && <EventModal />}
              {adminPanelOpen && <AdminPanel onClose={() => useUIStore.getState().setAdminPanelOpen(false)} />}
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
