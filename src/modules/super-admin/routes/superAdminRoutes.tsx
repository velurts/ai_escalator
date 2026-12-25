/* oxlint-disable react/only-export-components */
import { lazy } from 'react';
import { Navigate, Route } from 'react-router-dom';
import { ROUTES } from '@/config/routes';
import { SuperAdminLayout } from '@/modules/shared/layouts/SuperAdminLayout';
import { SuperAdminRoute } from '@/routes/SuperAdminRoute';

const SuperAdminDashboardPage = lazy(() =>
  import('@/modules/super-admin/pages/dashboard/SuperAdminDashboardPage').then((m) => ({
    default: m.SuperAdminDashboardPage,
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
const CamerasPage = lazy(() =>
  import('@/modules/shared/pages/cameras/CamerasPage').then((m) => ({ default: m.CamerasPage }))
);
const ReturnedDevicesPage = lazy(() =>
  import('@/modules/super-admin/pages/devices/ReturnedDevicesPage').then((m) => ({
    default: m.ReturnedDevicesPage,
  }))
);
const DeviceHealthMonitorPage = lazy(() =>
  import('@/modules/super-admin/pages/devices/DeviceHealthMonitorPage').then((m) => ({
    default: m.DeviceHealthMonitorPage,
  }))
);
const CameraDetailsPage = lazy(() =>
  import('@/modules/shared/pages/cameras/CameraDetailsPage').then((m) => ({
    default: m.CameraDetailsPage,
  }))
);

export const superAdminRoutes = (
  <Route element={<SuperAdminRoute strict />}>
    <Route element={<SuperAdminLayout />}>
      <Route
        path={ROUTES.SUPER_ADMIN.ROOT}
        element={<Navigate to={ROUTES.SUPER_ADMIN.DASHBOARD} replace />}
      />
      <Route path={ROUTES.SUPER_ADMIN.DASHBOARD} element={<SuperAdminDashboardPage />} />
      <Route path={ROUTES.SUPER_ADMIN.ORGANIZATIONS} element={<OrganizationsPage />} />
      <Route
        path={ROUTES.SUPER_ADMIN.ORGANIZATION_DETAILS()}
        element={<OrganizationDetailsPage />}
      />
      <Route
        path={ROUTES.SUPER_ADMIN.USERS}
        element={<UsersPage key="sa-users" panelMode="super-admin" />}
      />
      <Route
        path={ROUTES.SUPER_ADMIN.ALERTS}
        element={<AlertsPage key="sa-alerts" panelMode="super-admin" />}
      />
      <Route
        path={ROUTES.SUPER_ADMIN.DAILY_EVENT_COUNT}
        element={<DailyEventCountPage key="sa-daily-counts" panelMode="super-admin" />}
      />
      <Route path={ROUTES.SUPER_ADMIN.MEDIA} element={<MediaGalleryPage key="sa-media" />} />
      <Route
        path={ROUTES.SUPER_ADMIN.CAMERAS}
        element={<CamerasPage key="sa-cameras" panelMode="super-admin" />}
      />
      <Route path={ROUTES.SUPER_ADMIN.RETURNED_DEVICES} element={<ReturnedDevicesPage />} />
      <Route path={ROUTES.SUPER_ADMIN.DEVICE_HEALTH} element={<DeviceHealthMonitorPage />} />
      <Route path={ROUTES.SUPER_ADMIN.CAMERA_DETAILS()} element={<CameraDetailsPage isAdmin />} />
    </Route>
  </Route>
);
