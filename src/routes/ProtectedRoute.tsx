import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { ROUTES } from '@/config/routes';
import { useAuth } from '@/modules/shared/hooks/useAuth';
import { usePermissions } from '@/modules/shared/hooks/usePermissions';
import { useAppDispatch } from '@/redux/hooks';
import { clearSession } from '@/redux/slices/authSlice';
import type { UserRoleName } from '@/modules/shared/types';

interface ProtectedRouteProps {
  allowedRoles?: UserRoleName[];
  requiredPermissions?: string[];
}

export function ProtectedRoute({ allowedRoles, requiredPermissions }: ProtectedRouteProps) {
  const location = useLocation();
  const dispatch = useAppDispatch();
  const { isAuthenticated, user, expiresAt } = useAuth();
  const { hasRole, hasAllPermissions } = usePermissions();

  useEffect(() => {
    if (!expiresAt) return;
    const delay = new Date(expiresAt).getTime() - Date.now();
    const timer = setTimeout(() => {
      dispatch(clearSession());
    }, Math.max(0, delay));
    return () => clearTimeout(timer);
  }, [expiresAt, dispatch]);

  if (!isAuthenticated || !user) {
    return <Navigate to={ROUTES.LOGIN} state={{ from: location }} replace />;
  }

  if (allowedRoles && !hasRole(allowedRoles)) {
    return <Navigate to={ROUTES.FORBIDDEN} replace />;
  }

  if (requiredPermissions && requiredPermissions.length > 0 && !hasAllPermissions(requiredPermissions)) {
    return <Navigate to={ROUTES.FORBIDDEN} replace />;
  }

  return <Outlet />;
}
