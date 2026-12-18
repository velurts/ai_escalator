import { Outlet, useLocation } from 'react-router-dom';

export function AuthLayout() {
  const location = useLocation();

  return (
    <div className="flex min-h-screen items-center justify-center overflow-x-hidden bg-[#F8FAFC] p-4">
      <div key={location.pathname} className="flex w-full justify-center animate-page-enter">
        <Outlet />
      </div>
    </div>
  );
}
