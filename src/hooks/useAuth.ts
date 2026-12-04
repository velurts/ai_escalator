import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '@/config/routes';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { clearSession } from '@/store/slices/authSlice';

export function useAuth() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { user, token, role, isAuthenticated, expiresAt } = useAppSelector((s) => s.auth);

  const isAdmin = role === 'Super Admin' || role === 'Admin';
  const isSuperAdmin = role === 'Super Admin';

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
    isAdmin,
    isSuperAdmin,
    logout,
  };
}
