import { Navigate, Outlet } from 'react-router-dom';
import { ROUTES } from '@/config/routes';
import { useAppSelector } from '@/store/hooks';

interface SuperAdminRouteProps {
  strict?: boolean;
}

export function SuperAdminRoute({ strict = false }: SuperAdminRouteProps) {
  const { isAuthenticated, role } = useAppSelector((s) => s.auth);

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.LOGIN} replace />;
  }

  const allowed = strict ? role === 'Super Admin' : role === 'Super Admin' || role === 'Admin';
  if (!allowed) {
    return <Navigate to={ROUTES.FORBIDDEN} replace />;
  }

  return <Outlet />;
}
