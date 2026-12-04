import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/modules/shared/hooks/useAuth';

export function PublicRoute() {
  const { isAuthenticated, role, dashboardRoute } = useAuth();

  if (isAuthenticated && role) {
    return <Navigate to={dashboardRoute} replace />;
  }

  return <Outlet />;
}
