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
const UsersPage = lazy(() =>
  import('@/modules/shared/pages/users/UsersPage').then((m) => ({ default: m.UsersPage }))
);
const CamerasPage = lazy(() =>
  import('@/modules/shared/pages/cameras/CamerasPage').then((m) => ({ default: m.CamerasPage }))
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
      <Route path={ROUTES.SUPER_ADMIN.SITES} element={<SitesPage />} />
      <Route path={ROUTES.SUPER_ADMIN.SITE_DETAILS()} element={<SiteDetailsPage />} />
      <Route
        path={ROUTES.SUPER_ADMIN.USERS}
        element={<UsersPage key="sa-users" panelMode="super-admin" />}
      />
      <Route
        path={ROUTES.SUPER_ADMIN.CAMERAS}
        element={<CamerasPage key="sa-cameras" panelMode="super-admin" />}
      />
      <Route path={ROUTES.SUPER_ADMIN.CAMERA_DETAILS()} element={<CameraDetailsPage isAdmin />} />
      <Route path={ROUTES.SUPER_ADMIN.CAMERA_ASSIGNMENT} element={<CameraAssignmentPage />} />
    </Route>
  </Route>
);
