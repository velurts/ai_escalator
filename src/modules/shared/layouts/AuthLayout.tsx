import { Outlet, useLocation } from 'react-router-dom';
import { ROUTES } from '@/config/routes';

export function AuthLayout() {
  const location = useLocation();
  const isLogin = location.pathname === ROUTES.LOGIN;

  if (isLogin) {
    return (
      <div key={location.pathname} className="min-h-screen w-full animate-page-enter">
        <Outlet />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center overflow-x-hidden bg-[#F8FAFC] p-4">
      <div key={location.pathname} className="flex w-full justify-center animate-page-enter">
        <Outlet />
      </div>
    </div>
  );
}
