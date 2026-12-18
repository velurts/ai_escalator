import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '@/config/routes';
import { queryClient } from '@/modules/shared/queries/queryClient';
import { authService } from '@/modules/shared/services/authService';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { clearSession } from '@/redux/slices/authSlice';

export function useAuth() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { user, token, role, isAuthenticated, bootstrapping, authError } = useAppSelector(
    (s) => s.auth
  );

  const isSuperAdmin = role === 'Super Admin';
  const isAdmin = role === 'Admin';
  const isUser = Boolean(role && !isSuperAdmin && !isAdmin);

  const dashboardRoute = isSuperAdmin
    ? ROUTES.SUPER_ADMIN.ORGANIZATIONS
    : isAdmin
    ? ROUTES.ADMIN.USERS
    : ROUTES.USER.DASHBOARD;

  const logout = useCallback(async () => {
    await authService.logout().catch(() => undefined);
    queryClient.clear();
    dispatch(clearSession());
    navigate(ROUTES.LOGIN, { replace: true });
  }, [dispatch, navigate]);

  return {
    user,
    token,
    role,
    isAuthenticated,
    bootstrapping,
    authError,
    isSuperAdmin,
    isAdmin,
    isUser,
    dashboardRoute,
    logout,
  };
}
