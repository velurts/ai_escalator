import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ROUTES } from '@/config/routes';
import { adminRoutes } from '@/modules/admin/routes/adminRoutes';
import { LoadingSkeleton } from '@/modules/shared/components/common/LoadingSkeleton';
import { useAuth } from '@/modules/shared/hooks/useAuth';
import { AuthLayout } from '@/modules/shared/layouts/AuthLayout';
import { superAdminRoutes } from '@/modules/super-admin/routes/superAdminRoutes';
import { userRoutes } from '@/modules/user/routes/userRoutes';
import { PublicRoute } from './PublicRoute';

const LoginPage = lazy(() =>
  import('@/modules/shared/pages/auth/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const UnauthorizedPage = lazy(() =>
  import('@/modules/shared/pages/auth/UnauthorizedPage').then((m) => ({
    default: m.UnauthorizedPage,
  }))
);
const ForbiddenPage = lazy(() =>
  import('@/modules/shared/pages/auth/ForbiddenPage').then((m) => ({ default: m.ForbiddenPage }))
);
const NotFoundPage = lazy(() =>
  import('@/modules/shared/pages/auth/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

function PageLoader() {
  return (
    <div className="p-6">
      <LoadingSkeleton rows={6} />
    </div>
  );
}

function RootRedirect() {
  const { isAuthenticated, dashboardRoute } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to={ROUTES.LOGIN} replace />;
  }
  return <Navigate to={dashboardRoute} replace />;
}

export function AppRouter() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<RootRedirect />} />

        <Route element={<AuthLayout />}>
          <Route element={<PublicRoute />}>
            <Route path={ROUTES.LOGIN} element={<LoginPage />} />
          </Route>
          <Route path={ROUTES.UNAUTHORIZED} element={<UnauthorizedPage />} />
          <Route path={ROUTES.FORBIDDEN} element={<ForbiddenPage />} />
        </Route>

        {superAdminRoutes}
        {adminRoutes}
        {userRoutes}

        <Route element={<AuthLayout />}>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
