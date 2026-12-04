import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '@/config/routes';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { clearSession } from '@/redux/slices/authSlice';

export function useAuth() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { user, token, role, isAuthenticated, expiresAt } = useAppSelector((s) => s.auth);

  const isSuperAdmin = role === 'Super Admin';
  const isAdmin = role === 'Admin';
  const isUser = Boolean(role && !isSuperAdmin && !isAdmin);

  const dashboardRoute = isSuperAdmin
    ? ROUTES.SUPER_ADMIN.DASHBOARD
    : isAdmin
    ? ROUTES.ADMIN.DASHBOARD
    : ROUTES.USER.DASHBOARD;

  const logout = useCallback(() => {
    dispatch(clearSession());
    navigate(ROUTES.LOGIN, { replace: true });
  }, [dispatch, navigate]);

  return {
    user,
    token,
    role,
    isAuthenticated,
    expiresAt,
    isSuperAdmin,
    isAdmin,
    isUser,
    dashboardRoute,
    logout,
  };
}
