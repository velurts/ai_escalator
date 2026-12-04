import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { ROUTES } from '@/config/routes';
import { useAuth } from '@/hooks/useAuth';
import { usePermissions } from '@/hooks/usePermissions';
import { useAppDispatch } from '@/store/hooks';
import { clearSession } from '@/store/slices/authSlice';
import type { UserRoleName } from '@/types';

interface ProtectedRouteProps {
  allowedRoles?: UserRoleName[];
  requiredPermissions?: string[];
}

export function ProtectedRoute({ allowedRoles, requiredPermissions }: ProtectedRouteProps) {
  const location = useLocation();
  const dispatch = useAppDispatch();
  const { isAuthenticated, user, expiresAt } = useAuth();
  const { hasRole, hasAllPermissions } = usePermissions();
  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
    if (!expiresAt) return;
    const expiryMs = new Date(expiresAt).getTime();
    if (expiryMs <= Date.now()) {
      setIsExpired(true);
      dispatch(clearSession());
      return;
    }
    const timer = setTimeout(() => {
      setIsExpired(true);
      dispatch(clearSession());
    }, expiryMs - Date.now());
    return () => clearTimeout(timer);
  }, [expiresAt, dispatch]);

  if (isExpired) {
    return <Navigate to={ROUTES.UNAUTHORIZED} replace />;
  }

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
