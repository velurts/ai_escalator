import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { ROUTES } from '@/config/routes';
import { useAuth } from '@/hooks/useAuth';
import { AdminLayout } from '@/layouts/AdminLayout';
import { AuthLayout } from '@/layouts/AuthLayout';
import { UserLayout } from '@/layouts/UserLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { PublicRoute } from './PublicRoute';
import { SuperAdminRoute } from './SuperAdminRoute';

// Auth Pages
const LoginPage = lazy(() => import('@/pages/auth/LoginPage').then((m) => ({ default: m.LoginPage })));
const UnauthorizedPage = lazy(() =>
  import('@/pages/auth/UnauthorizedPage').then((m) => ({ default: m.UnauthorizedPage }))
);
const ForbiddenPage = lazy(() =>
  import('@/pages/auth/ForbiddenPage').then((m) => ({ default: m.ForbiddenPage }))
);
const NotFoundPage = lazy(() =>
  import('@/pages/auth/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

// Admin Pages
const AdminDashboardPage = lazy(() =>
  import('@/pages/admin/dashboard/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const OrganizationsPage = lazy(() =>
  import('@/pages/admin/organizations/OrganizationsPage').then((m) => ({ default: m.OrganizationsPage }))
);
const OrganizationDetailsPage = lazy(() =>
  import('@/pages/admin/organizations/OrganizationDetailsPage').then((m) => ({
    default: m.OrganizationDetailsPage,
  }))
);
const SitesPage = lazy(() =>
  import('@/pages/admin/sites/SitesPage').then((m) => ({ default: m.SitesPage }))
);
const SiteDetailsPage = lazy(() =>
  import('@/pages/admin/sites/SiteDetailsPage').then((m) => ({ default: m.SiteDetailsPage }))
);
const CamerasPage = lazy(() =>
  import('@/pages/admin/cameras/CamerasPage').then((m) => ({ default: m.CamerasPage }))
);
const CameraAssignmentPage = lazy(() =>
  import('@/pages/admin/cameras/CameraAssignmentPage').then((m) => ({ default: m.CameraAssignmentPage }))
);
const CameraStatusPage = lazy(() =>
  import('@/pages/admin/cameras/CameraStatusPage').then((m) => ({ default: m.CameraStatusPage }))
);
const CameraDetailsPage = lazy(() =>
  import('@/pages/admin/cameras/CameraDetailsPage').then((m) => ({ default: m.CameraDetailsPage }))
);
const UsersPage = lazy(() =>
  import('@/pages/admin/users/UsersPage').then((m) => ({ default: m.UsersPage }))
);
const RolesPermissionsPage = lazy(() =>
  import('@/pages/admin/users/RolesPermissionsPage').then((m) => ({ default: m.RolesPermissionsPage }))
);
const AIIntegrationPage = lazy(() =>
  import('@/pages/admin/integration/AIIntegrationPage').then((m) => ({ default: m.AIIntegrationPage }))
);
const AuditLogsPage = lazy(() =>
  import('@/pages/admin/audit-logs/AuditLogsPage').then((m) => ({ default: m.AuditLogsPage }))
);
const AdminSettingsPage = lazy(() =>
  import('@/pages/admin/settings/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage }))
);

// Shared & Customer User Pages
const LiveMonitoringPage = lazy(() =>
  import('@/pages/shared/LiveMonitoringPage').then((m) => ({ default: m.LiveMonitoringPage }))
);
const FaultsPage = lazy(() =>
  import('@/pages/shared/FaultsPage').then((m) => ({ default: m.FaultsPage }))
);
const AlertsPage = lazy(() =>
  import('@/pages/shared/AlertsPage').then((m) => ({ default: m.AlertsPage }))
);
const AnalyticsPage = lazy(() =>
  import('@/pages/shared/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage }))
);
const ReportsPage = lazy(() =>
  import('@/pages/shared/ReportsPage').then((m) => ({ default: m.ReportsPage }))
);
const UserDashboardPage = lazy(() =>
  import('@/pages/user/dashboard/UserDashboardPage').then((m) => ({ default: m.UserDashboardPage }))
);
const DetectionHistoryPage = lazy(() =>
  import('@/pages/user/history/DetectionHistoryPage').then((m) => ({ default: m.DetectionHistoryPage }))
);
const NotificationsPage = lazy(() =>
  import('@/pages/user/notifications/NotificationsPage').then((m) => ({ default: m.NotificationsPage }))
);
const UserSettingsPage = lazy(() =>
  import('@/pages/user/settings/UserSettingsPage').then((m) => ({ default: m.UserSettingsPage }))
);

function PageLoader() {
  return (
    <div className="p-6">
      <LoadingSkeleton rows={6} />
    </div>
  );
}

function RootRedirect() {
  const { isAuthenticated, isAdmin } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to={ROUTES.LOGIN} replace />;
  }
  return <Navigate to={isAdmin ? ROUTES.ADMIN.DASHBOARD : ROUTES.USER.DASHBOARD} replace />;
}

export function AppRouter() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Root */}
        <Route path="/" element={<RootRedirect />} />

        {/* Public / Auth Routes */}
        <Route element={<AuthLayout />}>
          <Route element={<PublicRoute />}>
            <Route path={ROUTES.LOGIN} element={<LoginPage />} />
          </Route>
          <Route path={ROUTES.UNAUTHORIZED} element={<UnauthorizedPage />} />
          <Route path={ROUTES.FORBIDDEN} element={<ForbiddenPage />} />
        </Route>

        {/* Admin Panel Routes */}
        <Route element={<ProtectedRoute allowedRoles={['Super Admin', 'Admin']} />}>
          <Route element={<AdminLayout />}>
            <Route path={ROUTES.ADMIN.ROOT} element={<Navigate to={ROUTES.ADMIN.DASHBOARD} replace />} />
            <Route path={ROUTES.ADMIN.DASHBOARD} element={<AdminDashboardPage />} />

            {/* Organizations & Sites */}
            <Route element={<ProtectedRoute requiredPermissions={['organizations:manage']} />}>
              <Route path={ROUTES.ADMIN.ORGANIZATIONS} element={<OrganizationsPage />} />
              <Route path={ROUTES.ADMIN.ORGANIZATIONS_NEW} element={<OrganizationsPage defaultOpenAdd />} />
              <Route path={ROUTES.ADMIN.ORGANIZATION_DETAILS()} element={<OrganizationDetailsPage />} />
            </Route>
            <Route element={<ProtectedRoute requiredPermissions={['sites:manage']} />}>
              <Route path={ROUTES.ADMIN.SITES} element={<SitesPage />} />
              <Route path={ROUTES.ADMIN.SITES_NEW} element={<SitesPage defaultOpenAdd />} />
              <Route path={ROUTES.ADMIN.SITE_DETAILS()} element={<SiteDetailsPage />} />
            </Route>

            {/* Cameras */}
            <Route element={<ProtectedRoute requiredPermissions={['cameras:manage']} />}>
              <Route path={ROUTES.ADMIN.CAMERAS} element={<CamerasPage isAdmin />} />
              <Route path={ROUTES.ADMIN.CAMERAS_NEW} element={<CamerasPage isAdmin defaultOpenAdd />} />
              <Route path={ROUTES.ADMIN.CAMERA_ASSIGNMENT} element={<CameraAssignmentPage />} />
              <Route path={ROUTES.ADMIN.CAMERA_STATUS} element={<CameraStatusPage isAdmin />} />
              <Route path={ROUTES.ADMIN.CAMERA_DETAILS()} element={<CameraDetailsPage isAdmin />} />
            </Route>

            {/* Users & Roles */}
            <Route element={<ProtectedRoute requiredPermissions={['users:manage']} />}>
              <Route path={ROUTES.ADMIN.USERS} element={<UsersPage />} />
              <Route path={ROUTES.ADMIN.USERS_NEW} element={<UsersPage defaultOpenAdd />} />
              <Route path={ROUTES.ADMIN.ROLES} element={<RolesPermissionsPage />} />
            </Route>

            {/* Live Monitoring */}
            <Route element={<ProtectedRoute requiredPermissions={['monitoring:view']} />}>
              <Route path={ROUTES.ADMIN.MONITORING} element={<LiveMonitoringPage isAdmin defaultLayout="4" />} />
              <Route path={ROUTES.ADMIN.MONITORING_GRID} element={<LiveMonitoringPage isAdmin defaultLayout="9" />} />
            </Route>

            {/* Fault Management */}
            <Route element={<ProtectedRoute requiredPermissions={['faults:view']} />}>
              <Route path={ROUTES.ADMIN.FAULTS} element={<FaultsPage isAdmin title="All Detected Faults" />} />
              <Route
                path={ROUTES.ADMIN.FAULTS_CRITICAL}
                element={<FaultsPage isAdmin defaultSeverity="Critical" title="Critical Faults" />}
              />
              <Route
                path={ROUTES.ADMIN.FAULTS_WARNINGS}
                element={<FaultsPage isAdmin defaultSeverity="Warning" title="Warning Events" />}
              />
              <Route path={ROUTES.ADMIN.FAULTS_HISTORY} element={<FaultsPage isAdmin title="Fault History" />} />
            </Route>

            {/* Alert Management */}
            <Route element={<ProtectedRoute requiredPermissions={['alerts:manage']} />}>
              <Route path={ROUTES.ADMIN.ALERTS} element={<AlertsPage isAdmin title="All Alerts" />} />
              <Route
                path={ROUTES.ADMIN.ALERTS_NEW}
                element={<AlertsPage isAdmin defaultStatus="New" title="New Alerts" />}
              />
              <Route
                path={ROUTES.ADMIN.ALERTS_ACKNOWLEDGED}
                element={<AlertsPage isAdmin defaultStatus="Acknowledged" title="Acknowledged Alerts" />}
              />
              <Route
                path={ROUTES.ADMIN.ALERTS_ASSIGNED}
                element={<AlertsPage isAdmin defaultStatus="Assigned" title="Assigned Alerts" />}
              />
              <Route
                path={ROUTES.ADMIN.ALERTS_IN_PROGRESS}
                element={<AlertsPage isAdmin defaultStatus="In Progress" title="In Progress Alerts" />}
              />
              <Route
                path={ROUTES.ADMIN.ALERTS_RESOLVED}
                element={<AlertsPage isAdmin defaultStatus="Resolved" title="Resolved Alerts" />}
              />
            </Route>

            {/* Analytics & Reports */}
            <Route element={<ProtectedRoute requiredPermissions={['analytics:view']} />}>
              <Route
                path={ROUTES.ADMIN.ANALYTICS_CAMERAS}
                element={<AnalyticsPage isAdmin title="Camera Analytics" />}
              />
              <Route
                path={ROUTES.ADMIN.ANALYTICS_FAULTS}
                element={<AnalyticsPage isAdmin title="Fault Analytics" />}
              />
            </Route>
            <Route element={<ProtectedRoute requiredPermissions={['reports:export']} />}>
              <Route
                path={ROUTES.ADMIN.REPORTS_ALERTS}
                element={<ReportsPage isAdmin defaultTab="alerts" title="Alert Reports" />}
              />
              <Route
                path={ROUTES.ADMIN.REPORTS_SITES}
                element={<ReportsPage isAdmin defaultTab="sites" title="Site Reports" />}
              />
              <Route
                path={ROUTES.ADMIN.REPORTS_ORGANIZATIONS}
                element={<ReportsPage isAdmin defaultTab="camera-status" title="Organization Reports" />}
              />
            </Route>

            {/* System (Super Admin / Admin) */}
            <Route element={<SuperAdminRoute />}>
              <Route path={ROUTES.ADMIN.INTEGRATION} element={<AIIntegrationPage />} />
              <Route path={ROUTES.ADMIN.AUDIT_LOGS} element={<AuditLogsPage />} />
              <Route path={ROUTES.ADMIN.SETTINGS} element={<AdminSettingsPage />} />
            </Route>
          </Route>
        </Route>

        {/* Customer User Panel Routes */}
        <Route
          element={
            <ProtectedRoute
              allowedRoles={['Customer Admin', 'Site Manager', 'Viewer', 'Super Admin', 'Admin']}
            />
          }
        >
          <Route element={<UserLayout />}>
            <Route path={ROUTES.USER.ROOT} element={<Navigate to={ROUTES.USER.DASHBOARD} replace />} />
            <Route path={ROUTES.USER.DASHBOARD} element={<UserDashboardPage />} />

            <Route element={<ProtectedRoute requiredPermissions={['monitoring:view']} />}>
              <Route
                path={ROUTES.USER.MONITORING}
                element={<LiveMonitoringPage isAdmin={false} defaultLayout="4" />}
              />
              <Route
                path={ROUTES.USER.MONITORING_GRID}
                element={<LiveMonitoringPage isAdmin={false} defaultLayout="9" />}
              />
            </Route>

            <Route element={<ProtectedRoute requiredPermissions={['cameras:view']} />}>
              <Route path={ROUTES.USER.CAMERAS} element={<CamerasPage isAdmin={false} />} />
              <Route path={ROUTES.USER.CAMERA_STATUS} element={<CameraStatusPage isAdmin={false} />} />
              <Route path={ROUTES.USER.CAMERA_DETAILS()} element={<CameraDetailsPage isAdmin={false} />} />
            </Route>

            <Route element={<ProtectedRoute requiredPermissions={['faults:view']} />}>
              <Route path={ROUTES.USER.FAULTS} element={<FaultsPage isAdmin={false} title="All Faults" />} />
              <Route
                path={ROUTES.USER.FAULTS_CRITICAL}
                element={<FaultsPage isAdmin={false} defaultSeverity="Critical" title="Critical Faults" />}
              />
              <Route
                path={ROUTES.USER.FAULTS_WARNINGS}
                element={<FaultsPage isAdmin={false} defaultSeverity="Warning" title="Warning Events" />}
              />
              <Route path={ROUTES.USER.HISTORY} element={<DetectionHistoryPage />} />
            </Route>

            <Route element={<ProtectedRoute requiredPermissions={['alerts:manage']} />}>
              <Route path={ROUTES.USER.ALERTS} element={<AlertsPage isAdmin={false} title="All Alerts" />} />
              <Route
                path={ROUTES.USER.ALERTS_NEW}
                element={<AlertsPage isAdmin={false} defaultStatus="New" title="New Alerts" />}
              />
              <Route
                path={ROUTES.USER.ALERTS_ACKNOWLEDGED}
                element={<AlertsPage isAdmin={false} defaultStatus="Acknowledged" title="Acknowledged Alerts" />}
              />
              <Route
                path={ROUTES.USER.ALERTS_IN_PROGRESS}
                element={<AlertsPage isAdmin={false} defaultStatus="In Progress" title="In Progress Alerts" />}
              />
              <Route
                path={ROUTES.USER.ALERTS_RESOLVED}
                element={<AlertsPage isAdmin={false} defaultStatus="Resolved" title="Resolved Alerts" />}
              />
            </Route>

            <Route element={<ProtectedRoute requiredPermissions={['analytics:view']} />}>
              <Route
                path={ROUTES.USER.ANALYTICS}
                element={<AnalyticsPage isAdmin={false} title="Camera Analytics" />}
              />
            </Route>

            <Route element={<ProtectedRoute requiredPermissions={['reports:export']} />}>
              <Route path={ROUTES.USER.REPORTS} element={<ReportsPage isAdmin={false} title="Reports" />} />
            </Route>

            <Route path={ROUTES.USER.NOTIFICATIONS} element={<NotificationsPage />} />
            <Route path={ROUTES.USER.SETTINGS} element={<UserSettingsPage />} />
          </Route>
        </Route>

        {/* 404 Not Found */}
        <Route element={<AuthLayout />}>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
