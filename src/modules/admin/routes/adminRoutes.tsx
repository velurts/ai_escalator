/* oxlint-disable react/only-export-components */
import { lazy } from 'react';
import { Navigate, Route } from 'react-router-dom';
import { ROUTES } from '@/config/routes';
import { AdminLayout } from '@/modules/shared/layouts/AdminLayout';
import { ProtectedRoute } from '@/routes/ProtectedRoute';

const AdminDashboardPage = lazy(() =>
  import('@/modules/admin/pages/dashboard/AdminDashboardPage').then((m) => ({
    default: m.AdminDashboardPage,
  }))
);
const OrganizationsPage = lazy(() =>
  import('@/modules/super-admin/pages/organizations/OrganizationsPage').then((m) => ({
    default: m.OrganizationsPage,
  }))
);
const OrganizationDetailsPage = lazy(() =>
  import('@/modules/super-admin/pages/organizations/OrganizationDetailsPage').then((m) => ({
    default: m.OrganizationDetailsPage,
  }))
);
const PlacesPage = lazy(() =>
  import('@/modules/shared/pages/places/PlacesPage').then((m) => ({ default: m.PlacesPage }))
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
const CameraEventsPage = lazy(() =>
  import('@/modules/shared/pages/monitoring/CameraEventsPage').then((m) => ({
    default: m.CameraEventsPage,
  }))
);
const FaultsPage = lazy(() =>
  import('@/modules/shared/pages/faults/FaultsPage').then((m) => ({ default: m.FaultsPage }))
);
const ReportsPage = lazy(() =>
  import('@/modules/shared/pages/reports/ReportsPage').then((m) => ({ default: m.ReportsPage }))
);
const AdminSettingsPage = lazy(() =>
  import('@/modules/shared/pages/settings/AdminSettingsPage').then((m) => ({
    default: m.AdminSettingsPage,
  }))
);

export const adminRoutes = (
  <Route element={<ProtectedRoute allowedRoles={['Admin']} />}>
    <Route element={<AdminLayout />}>
      <Route path={ROUTES.ADMIN.ROOT} element={<Navigate to={ROUTES.ADMIN.DASHBOARD} replace />} />
      <Route path={ROUTES.ADMIN.DASHBOARD} element={<AdminDashboardPage />} />
      <Route path={ROUTES.ADMIN.ORGANIZATIONS} element={<OrganizationsPage />} />
      <Route
        path={ROUTES.ADMIN.ORGANIZATION_DETAILS()}
        element={<OrganizationDetailsPage />}
      />
      <Route path={ROUTES.ADMIN.PLACES} element={<PlacesPage />} />
      <Route
        path={ROUTES.ADMIN.CAMERAS}
        element={<CameraMonitoringHubPage key="adm-cam-list" defaultTab="list" />}
      />
      <Route path={ROUTES.ADMIN.CAMERA_DETAILS()} element={<CameraDetailsPage isAdmin />} />
      <Route path={ROUTES.ADMIN.USERS} element={<UsersPage key="adm-users" panelMode="admin" />} />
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
      <Route
        path={ROUTES.ADMIN.CAMERA_EVENTS}
        element={<CameraEventsPage />}
      />
      <Route
        path={ROUTES.ADMIN.FAULTS}
        element={<FaultsPage isAdmin={false} title="Fault Monitoring" />}
      />
      <Route
        path={ROUTES.ADMIN.REPORTS}
        element={<ReportsPage isAdmin={false} defaultTab="camera-status" title="Reports" />}
      />
      <Route path={ROUTES.ADMIN.SETTINGS} element={<AdminSettingsPage />} />
    </Route>
  </Route>
);
