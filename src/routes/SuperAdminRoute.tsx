import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { ROUTES } from '@/config/routes';
import { useAppSelector } from '@/redux/hooks';

interface SuperAdminRouteProps {
  strict?: boolean;
}

export function SuperAdminRoute({ strict = false }: SuperAdminRouteProps) {
  const location = useLocation();
  const { isAuthenticated, user, role } = useAppSelector((s) => s.auth);

  if (!isAuthenticated || !user) {
    return <Navigate to={ROUTES.LOGIN} state={{ from: location }} replace />;
  }

  const allowed = strict ? role === 'Super Admin' : role === 'Super Admin' || role === 'Admin';
  if (!allowed) {
    return <Navigate to={ROUTES.FORBIDDEN} replace />;
  }

  return <Outlet />;
}
