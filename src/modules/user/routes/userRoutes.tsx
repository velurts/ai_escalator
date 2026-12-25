/* oxlint-disable react/only-export-components */
import { lazy } from 'react';
import { Navigate, Route } from 'react-router-dom';
import { ROUTES } from '@/config/routes';
import { UserLayout } from '@/modules/shared/layouts/UserLayout';
import { ProtectedRoute } from '@/routes/ProtectedRoute';

const UserDashboardPage = lazy(() =>
  import('@/modules/user/pages/dashboard/UserDashboardPage').then((m) => ({
    default: m.UserDashboardPage,
  }))
);
const LiveMonitoringPage = lazy(() =>
  import('@/modules/shared/pages/monitoring/LiveMonitoringPage').then((m) => ({
    default: m.LiveMonitoringPage,
  }))
);
const CamerasPage = lazy(() =>
  import('@/modules/shared/pages/cameras/CamerasPage').then((m) => ({ default: m.CamerasPage }))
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

export const userRoutes = (
  <Route element={<ProtectedRoute allowedRoles={['User']} />}>
    <Route element={<UserLayout />}>
      <Route path={ROUTES.USER.ROOT} element={<Navigate to={ROUTES.USER.DASHBOARD} replace />} />
      <Route path={ROUTES.USER.DASHBOARD} element={<UserDashboardPage />} />
      <Route
        path={ROUTES.USER.MONITORING}
        element={
          <LiveMonitoringPage
            key="usr-mon-all"
            isAdmin={false}
            defaultLayout="4"
            defaultEquipmentType="ALL"
          />
        }
      />
      <Route
        path={ROUTES.USER.MONITORING_LIFT}
        element={
          <LiveMonitoringPage
            key="usr-mon-lift"
            isAdmin={false}
            defaultLayout="4"
            defaultEquipmentType="LIFT"
          />
        }
      />
      <Route
        path={ROUTES.USER.MONITORING_ESCALATOR}
        element={
          <LiveMonitoringPage
            key="usr-mon-esc"
            isAdmin={false}
            defaultLayout="4"
            defaultEquipmentType="ESCALATOR"
          />
        }
      />
      <Route
        path={ROUTES.USER.DEVICE_STATUS}
        element={<DeviceHealthMonitorPage key="usr-dev-status" panelMode="user" />}
      />
      <Route
        path={ROUTES.USER.CAMERAS}
        element={<CamerasPage key="usr-cameras" panelMode="user" />}
      />
      <Route path={ROUTES.USER.CAMERA_DETAILS()} element={<CameraDetailsPage isAdmin={false} />} />
      <Route
        path={ROUTES.USER.ALERTS}
        element={<AlertsPage key="usr-alerts" panelMode="user" />}
      />
      <Route
        path={ROUTES.USER.DAILY_EVENT_COUNT}
        element={<DailyEventCountPage key="usr-daily-counts" panelMode="user" />}
      />
      <Route path={ROUTES.USER.MEDIA} element={<MediaGalleryPage key="usr-media" />} />
      <Route
        path={ROUTES.USER.REPORTS}
        element={<ReportsPage isAdmin={false} defaultTab="camera-status" title="Reports" />}
      />
    </Route>
  </Route>
);
