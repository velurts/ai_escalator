import { Outlet } from 'react-router-dom';
import { AppHeader } from '@/modules/shared/components/layout/AppHeader';
import { AppSidebar } from '@/modules/shared/components/layout/AppSidebar';
import { SUPER_ADMIN_NAV_ITEMS } from '@/modules/shared/constants/navigation';

export function SuperAdminLayout() {
  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      <AppSidebar items={SUPER_ADMIN_NAV_ITEMS} panelLabel="Super Admin Control" />
      <div className="flex flex-1 flex-col min-w-0">
        <AppHeader />
        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
