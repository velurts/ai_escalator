import { useMemo } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { ROUTES } from '@/config/routes';
import { AppHeader } from '@/modules/shared/components/layout/AppHeader';
import { AppSidebar } from '@/modules/shared/components/layout/AppSidebar';
import { ADMIN_NAV_ITEMS } from '@/modules/shared/constants/navigation';
import { useAppSelector } from '@/redux/hooks';

export function AdminLayout() {
  const location = useLocation();
  const selectedOrgId = useAppSelector((s) => s.auth.selectedOrgId);

  const navItems = useMemo(
    () =>
      ADMIN_NAV_ITEMS.map((item) =>
        item.id === 'organizations' && selectedOrgId
          ? {
              ...item,
              label: 'Organization',
              to: ROUTES.ADMIN.ORGANIZATION_DETAILS(selectedOrgId),
            }
          : item
      ),
    [selectedOrgId]
  );

  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      <AppSidebar items={navItems} panelLabel="Organization Admin" />
      <div className="flex flex-1 flex-col min-w-0">
        <AppHeader />
        <main className="flex-1 overflow-x-hidden p-4 sm:p-6">
          <div key={`${location.pathname}-${selectedOrgId ?? ''}`} className="animate-page-enter">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
