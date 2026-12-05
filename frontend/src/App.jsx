import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import DashboardLayout from './layouts/DashboardLayout';
import PublicLayout from './layouts/PublicLayout';
import AdminApprovalsPage from './pages/admin/AdminApprovalsPage';
import AdminAuditLogsPage from './pages/admin/AdminAuditLogsPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminDepartmentsPage from './pages/admin/AdminDepartmentsPage';
import AdminIotDevicesPage from './pages/admin/AdminIotDevicesPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import CitizenDashboardPage from './pages/citizen/CitizenDashboardPage';
import CreateReportPage from './pages/citizen/CreateReportPage';
import MyReportsPage from './pages/citizen/MyReportsPage';
import CitizenReportsQueuePage from './pages/official/CitizenReportsQueuePage';
import CreateAnnouncementPage from './pages/official/CreateAnnouncementPage';
import ManageAnnouncementsPage from './pages/official/ManageAnnouncementsPage';
import OfficialDashboardPage from './pages/official/OfficialDashboardPage';
import AdminLoginPage from './pages/public/AdminLoginPage';
import AlertDetailsPage from './pages/public/AlertDetailsPage';
import ForgotResetPasswordPage from './pages/public/ForgotResetPasswordPage';
import HomePage from './pages/public/HomePage';
import LoginPage from './pages/public/LoginPage';
import PublicAlertsPage from './pages/public/PublicAlertsPage';
import RegisterPage from './pages/public/RegisterPage';
import NotificationsPage from './pages/shared/NotificationsPage';
import ProfileSettingsPage from './pages/shared/ProfileSettingsPage';
import GuestOnlyRoute from './routes/GuestOnlyRoute';
import ProtectedRoute from './routes/ProtectedRoute';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Website Routes (only accessible when logged out — must logout to return Home) */}
          <Route element={<GuestOnlyRoute />}>
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route path="/register" element={<RegisterPage defaultType="citizen" />} />
              <Route
                path="/register/citizen"
                element={<RegisterPage defaultType="citizen" />}
              />
              <Route
                path="/register/official"
                element={<RegisterPage defaultType="official" />}
              />
              <Route
                path="/forgot-password"
                element={<ForgotResetPasswordPage mode="forgot" />}
              />
              <Route
                path="/reset-password"
                element={<ForgotResetPasswordPage mode="reset" />}
              />
            </Route>
          </Route>

          {/* Protected Alerts Feed & Details (requires login as Citizen, Official, or Admin) */}
          <Route element={<ProtectedRoute allowedRoles={['citizen', 'official', 'admin']} />}>
            <Route element={<DashboardLayout />}>
              <Route path="/alerts" element={<PublicAlertsPage />} />
              <Route path="/alerts/:id" element={<AlertDetailsPage />} />
            </Route>
          </Route>

          {/* Citizen Dashboard Routes */}
          <Route element={<ProtectedRoute allowedRoles={['citizen']} />}>
            <Route path="/citizen" element={<DashboardLayout />}>
              <Route index element={<CitizenDashboardPage />} />
              <Route path="profile" element={<ProfileSettingsPage mode="profile" />} />
              <Route path="reports" element={<MyReportsPage />} />
              <Route path="report/new" element={<CreateReportPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="settings" element={<ProfileSettingsPage mode="settings" />} />
            </Route>
          </Route>

          {/* Government Official Dashboard Routes */}
          <Route element={<ProtectedRoute allowedRoles={['official']} />}>
            <Route path="/official" element={<DashboardLayout />}>
              <Route index element={<OfficialDashboardPage />} />
              <Route path="profile" element={<ProfileSettingsPage mode="profile" />} />
              <Route path="announcements/new" element={<CreateAnnouncementPage />} />
              <Route
                path="announcements"
                element={<ManageAnnouncementsPage scope="mine" title="My Announcements" />}
              />
              <Route
                path="manage"
                element={
                  <ManageAnnouncementsPage
                    scope="department"
                    title="Manage Department Announcements"
                  />
                }
              />
              <Route path="reports" element={<CitizenReportsQueuePage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="settings" element={<ProfileSettingsPage mode="settings" />} />
            </Route>
          </Route>

          {/* Administrator Dashboard Routes */}
          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route path="/admin" element={<DashboardLayout />}>
              <Route index element={<AdminDashboardPage />} />
              <Route
                path="citizens"
                element={<AdminUsersPage roleFilter="citizen" title="Citizen Management" />}
              />
              <Route
                path="officials"
                element={
                  <AdminUsersPage
                    roleFilter="official"
                    title="Government User Management"
                  />
                }
              />
              <Route path="approvals" element={<AdminApprovalsPage />} />
              <Route path="departments" element={<AdminDepartmentsPage />} />
              <Route
                path="announcements"
                element={
                  <ManageAnnouncementsPage
                    scope="all"
                    title="Announcement Management"
                  />
                }
              />
              <Route path="reports" element={<CitizenReportsQueuePage />} />
              <Route path="iot" element={<AdminIotDevicesPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="audit-logs" element={<AdminAuditLogsPage />} />
              <Route path="settings" element={<ProfileSettingsPage mode="settings" />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
