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
const SitesPage = lazy(() =>
  import('@/modules/admin/pages/sites/SitesPage').then((m) => ({ default: m.SitesPage }))
);
const SiteDetailsPage = lazy(() =>
  import('@/modules/admin/pages/sites/SiteDetailsPage').then((m) => ({
    default: m.SiteDetailsPage,
  }))
);
const CameraAssignmentPage = lazy(() =>
  import('@/modules/admin/pages/camera-assignment/CameraAssignmentPage').then((m) => ({
    default: m.CameraAssignmentPage,
  }))
);
const CamerasPage = lazy(() =>
  import('@/modules/shared/pages/cameras/CamerasPage').then((m) => ({ default: m.CamerasPage }))
);
const CameraDetailsPage = lazy(() =>
  import('@/modules/shared/pages/cameras/CameraDetailsPage').then((m) => ({
    default: m.CameraDetailsPage,
  }))
);
const UsersPage = lazy(() =>
  import('@/modules/shared/pages/users/UsersPage').then((m) => ({ default: m.UsersPage }))
);
const LiveMonitoringPage = lazy(() =>
  import('@/modules/shared/pages/monitoring/LiveMonitoringPage').then((m) => ({
    default: m.LiveMonitoringPage,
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
      <Route path={ROUTES.ADMIN.SITES} element={<SitesPage />} />
      <Route path={ROUTES.ADMIN.SITE_DETAILS()} element={<SiteDetailsPage />} />
      <Route
        path={ROUTES.ADMIN.CAMERAS}
        element={<CamerasPage key="adm-cameras" panelMode="admin" />}
      />
      <Route path={ROUTES.ADMIN.CAMERA_DETAILS()} element={<CameraDetailsPage isAdmin />} />
      <Route path={ROUTES.ADMIN.CAMERA_ASSIGNMENT} element={<CameraAssignmentPage />} />
      <Route path={ROUTES.ADMIN.USERS} element={<UsersPage key="adm-users" panelMode="admin" />} />
      <Route
        path={ROUTES.ADMIN.MONITORING}
        element={
          <LiveMonitoringPage
            key="adm-mon-all"
            isAdmin={false}
            defaultLayout="4"
            defaultEquipmentType="ALL"
          />
        }
      />
      <Route
        path={ROUTES.ADMIN.MONITORING_LIFT}
        element={
          <LiveMonitoringPage
            key="adm-mon-lift"
            isAdmin={false}
            defaultLayout="4"
            defaultEquipmentType="LIFT"
          />
        }
      />
      <Route
        path={ROUTES.ADMIN.MONITORING_ESCALATOR}
        element={
          <LiveMonitoringPage
            key="adm-mon-esc"
            isAdmin={false}
            defaultLayout="4"
            defaultEquipmentType="ESCALATOR"
          />
        }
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
