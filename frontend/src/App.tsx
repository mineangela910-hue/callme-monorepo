import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useAuthStore } from './store/authStore';

// Layout
import AppLayout from './components/layout/AppLayout';

// Auth Pages
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminLeadsPage from './pages/admin/AdminLeadsPage';
import AdminCampaignsPage from './pages/admin/AdminCampaignsPage';
import AdminCallsPage from './pages/admin/AdminCallsPage';
import AdminReportsPage from './pages/admin/AdminReportsPage';
import AdminSettingsPage from './pages/admin/AdminSettingsPage';
import AdminIVREditorPage from './pages/admin/AdminIVREditorPage';
import AdminContactsPage from './pages/admin/AdminContactsPage';

// Agent Pages
import AgentSoftphone from './pages/agent/AgentSoftphone';
import AgentLeadsPage from './pages/agent/AgentLeadsPage';
import AgentCallsPage from './pages/agent/AgentCallsPage';

// Supervisor Pages
import SupervisorWallboard from './pages/supervisor/SupervisorWallboard';
import SupervisorAgentsPage from './pages/supervisor/SupervisorAgentsPage';
import SupervisorCallsPage from './pages/supervisor/SupervisorCallsPage';
import SupervisorReportsPage from './pages/supervisor/SupervisorReportsPage';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function RoleRedirect() {
  const { user } = useAuthStore();
  switch (user?.role) {
    case 'ADMIN':
    case 'MANAGER':
      return <Navigate to="/admin" replace />;
    case 'SUPERVISOR':
      return <Navigate to="/supervisor" replace />;
    case 'AGENT':
      return <Navigate to="/agent" replace />;
    default:
      return <Navigate to="/login" replace />;
  }
}

function App() {
  const { isAuthenticated, fetchMe } = useAuthStore();

  useEffect(() => {
    if (isAuthenticated) {
      fetchMe();
    }
  }, [isAuthenticated, fetchMe]);

  return (
    <>
      <Toaster position="top-right" toastOptions={{
        className: 'glass-card-solid !rounded-xl !text-sm !font-medium',
        duration: 4000,
      }} />
      <Router>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Protected Routes */}
          <Route path="/" element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }>
            {/* Role-based redirect */}
            <Route index element={<RoleRedirect />} />

            {/* Admin/Manager Routes */}
            <Route path="admin" element={<AdminDashboard />} />
            <Route path="admin/users" element={<AdminUsersPage />} />
            <Route path="admin/leads" element={<AdminLeadsPage />} />
            <Route path="admin/campaigns" element={<AdminCampaignsPage />} />
            <Route path="admin/calls" element={<AdminCallsPage />} />
            <Route path="admin/reports" element={<AdminReportsPage />} />
            <Route path="admin/settings" element={<AdminSettingsPage />} />
            <Route path="admin/ivr-editor" element={<AdminIVREditorPage />} />
            <Route path="admin/contacts" element={<AdminContactsPage />} />

            {/* Agent Routes */}
            <Route path="agent" element={<AgentSoftphone />} />
            <Route path="agent/leads" element={<AgentLeadsPage />} />
            <Route path="agent/calls" element={<AgentCallsPage />} />

            {/* Supervisor Routes */}
            <Route path="supervisor" element={<SupervisorWallboard />} />
            <Route path="supervisor/agents" element={<SupervisorAgentsPage />} />
            <Route path="supervisor/calls" element={<SupervisorCallsPage />} />
            <Route path="supervisor/reports" element={<SupervisorReportsPage />} />
          </Route>

          {/* Catch all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </>
  );
}

export default App;
