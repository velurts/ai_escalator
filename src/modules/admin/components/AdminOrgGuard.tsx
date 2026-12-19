import { Navigate, Outlet } from 'react-router-dom';
import { ROUTES } from '@/config/routes';
import { useAppSelector } from '@/redux/hooks';

/** Ensures an ADMIN has a valid selected organization before entering AdminLayout routes. */
export function AdminOrgGuard() {
  const user = useAppSelector((s) => s.auth.user);
  const selectedOrgId = useAppSelector((s) => s.auth.selectedOrgId);

  if (!user || user.role !== 'Admin') {
    return <Navigate to={ROUTES.LOGIN} replace />;
  }

  const orgs = user.orgs ?? [];
  const isValidSelection = Boolean(selectedOrgId) && orgs.some((o) => o.id === selectedOrgId);

  if (!isValidSelection) {
    return <Navigate to={ROUTES.ADMIN.SELECT_ORGANIZATION} replace />;
  }

  return <Outlet />;
}
