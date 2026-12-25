/* oxlint-disable react/only-export-components */
import { lazy } from 'react';
import { Navigate, Route } from 'react-router-dom';
import { ROUTES } from '@/config/routes';
import { AdminOrgGuard } from '@/modules/admin/components/AdminOrgGuard';
import { AdminLayout } from '@/modules/shared/layouts/AdminLayout';
import { useAppSelector } from '@/redux/hooks';
import { ProtectedRoute } from '@/routes/ProtectedRoute';

const AdminSelectOrganizationPage = lazy(() =>
  import('@/modules/admin/pages/organizations/AdminSelectOrganizationPage').then((m) => ({
    default: m.AdminSelectOrganizationPage,
  }))
);
const AdminDashboardPage = lazy(() =>
  import('@/modules/admin/pages/dashboard/AdminDashboardPage').then((m) => ({
    default: m.AdminDashboardPage,
  }))
);
const OrganizationDetailsPage = lazy(() =>
  import('@/modules/super-admin/pages/organizations/OrganizationDetailsPage').then((m) => ({
    default: m.OrganizationDetailsPage,
  }))
);
const DeviceHealthMonitorPage = lazy(() =>
  import('@/modules/super-admin/pages/devices/DeviceHealthMonitorPage').then((m) => ({
    default: m.DeviceHealthMonitorPage,
  }))
);
const CameraMonitoringHubPage = lazy(() =>
  import('@/modules/admin/pages/cameras/CameraMonitoringHubPage').then((m) => ({
    default: m.CameraMonitoringHubPage,
  }))
);
const CameraDetailsPage = lazy(() =>
  import('@/modules/shared/pages/cameras/CameraDetailsPage').then((m) => ({
    default: m.CameraDetailsPage,
  }))
);
const UsersPage = lazy(() =>
  import('@/modules/shared/pages/users/UsersPage').then((m) => ({ default: m.UsersPage }))
);
const AlertsPage = lazy(() =>
  import('@/modules/shared/pages/alerts/AlertsPage').then((m) => ({ default: m.AlertsPage }))
);
const DailyEventCountPage = lazy(() =>
  import('@/modules/shared/pages/alerts/DailyEventCountPage').then((m) => ({
    default: m.DailyEventCountPage,
  }))
);
const MediaGalleryPage = lazy(() =>
  import('@/modules/shared/pages/media/MediaGalleryPage').then((m) => ({
    default: m.MediaGalleryPage,
  }))
);
const ReportsPage = lazy(() =>
  import('@/modules/shared/pages/reports/ReportsPage').then((m) => ({ default: m.ReportsPage }))
);

function AdminOrganizationsRedirect() {
  const selectedOrgId = useAppSelector((s) => s.auth.selectedOrgId);
  if (selectedOrgId) {
    return <Navigate to={ROUTES.ADMIN.ORGANIZATION_DETAILS(selectedOrgId)} replace />;
  }
  return <Navigate to={ROUTES.ADMIN.SELECT_ORGANIZATION} replace />;
}

function AdminDeviceStatusRoute() {
  const selectedOrgId = useAppSelector((s) => s.auth.selectedOrgId) ?? '';
  return (
    <DeviceHealthMonitorPage
      key={`adm-dev-status-${selectedOrgId}`}
      panelMode="admin"
      fixedOrgId={selectedOrgId}
    />
  );
}

function AdminUsersRoute() {
  const selectedOrgId = useAppSelector((s) => s.auth.selectedOrgId) ?? '';
  return <UsersPage key={`adm-users-${selectedOrgId}`} panelMode="admin" fixedOrgId={selectedOrgId} />;
}

function AdminAlertsRoute() {
  const selectedOrgId = useAppSelector((s) => s.auth.selectedOrgId) ?? '';
  return <AlertsPage key={`adm-alerts-${selectedOrgId}`} panelMode="admin" fixedOrgId={selectedOrgId} />;
}

function AdminDailyEventCountRoute() {
  const selectedOrgId = useAppSelector((s) => s.auth.selectedOrgId) ?? '';
  return (
    <DailyEventCountPage
      key={`adm-daily-counts-${selectedOrgId}`}
      panelMode="admin"
      fixedOrgId={selectedOrgId}
    />
  );
}

export const adminRoutes = (
  <Route element={<ProtectedRoute allowedRoles={['Admin']} />}>
    <Route path={ROUTES.ADMIN.SELECT_ORGANIZATION} element={<AdminSelectOrganizationPage />} />
    <Route element={<AdminOrgGuard />}>
      <Route element={<AdminLayout />}>
        <Route path={ROUTES.ADMIN.ROOT} element={<Navigate to={ROUTES.ADMIN.DASHBOARD} replace />} />
        <Route path={ROUTES.ADMIN.DASHBOARD} element={<AdminDashboardPage />} />
        <Route path={ROUTES.ADMIN.ORGANIZATIONS} element={<AdminOrganizationsRedirect />} />
        <Route
          path={ROUTES.ADMIN.ORGANIZATION_DETAILS()}
          element={<OrganizationDetailsPage />}
        />
        <Route
          path={ROUTES.ADMIN.CAMERAS}
          element={<CameraMonitoringHubPage key="adm-cam-list" defaultTab="list" />}
        />
        <Route path={ROUTES.ADMIN.DEVICE_STATUS} element={<AdminDeviceStatusRoute />} />
        <Route path={ROUTES.ADMIN.CAMERA_DETAILS()} element={<CameraDetailsPage isAdmin />} />
        <Route path={ROUTES.ADMIN.USERS} element={<AdminUsersRoute />} />
        <Route
          path={ROUTES.ADMIN.MONITORING}
          element={
            <CameraMonitoringHubPage
              key="adm-mon-all"
              defaultTab="live"
              defaultEquipmentType="ALL"
            />
          }
        />
        <Route
          path={ROUTES.ADMIN.MONITORING_LIFT}
          element={
            <CameraMonitoringHubPage
              key="adm-mon-lift"
              defaultTab="live"
              defaultEquipmentType="LIFT"
            />
          }
        />
        <Route
          path={ROUTES.ADMIN.MONITORING_ESCALATOR}
          element={
            <CameraMonitoringHubPage
              key="adm-mon-esc"
              defaultTab="live"
              defaultEquipmentType="ESCALATOR"
            />
          }
        />
        <Route path={ROUTES.ADMIN.ALERTS} element={<AdminAlertsRoute />} />
        <Route path={ROUTES.ADMIN.DAILY_EVENT_COUNT} element={<AdminDailyEventCountRoute />} />
        <Route path={ROUTES.ADMIN.MEDIA} element={<MediaGalleryPage key="adm-media" />} />
        <Route
          path={ROUTES.ADMIN.CAMERA_EVENTS}
          element={<Navigate to={ROUTES.ADMIN.ALERTS} replace />}
        />
        <Route
          path={ROUTES.ADMIN.REPORTS}
          element={<ReportsPage isAdmin={false} defaultTab="camera-status" title="Reports" />}
        />
      </Route>
    </Route>
  </Route>
);
