import { Navigate, Outlet } from 'react-router-dom';
import { ROUTES } from '@/config/routes';
import { useAppSelector } from '@/store/hooks';

export function PublicRoute() {
  const { isAuthenticated, role } = useAppSelector((s) => s.auth);

  if (isAuthenticated && role) {
    const isAdmin = role === 'Super Admin' || role === 'Admin';
    return <Navigate to={isAdmin ? ROUTES.ADMIN.DASHBOARD : ROUTES.USER.DASHBOARD} replace />;
  }

  return <Outlet />;
}
