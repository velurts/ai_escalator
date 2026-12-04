import { Outlet } from 'react-router-dom';
import { AppHeader } from '@/modules/shared/components/layout/AppHeader';
import { AppSidebar } from '@/modules/shared/components/layout/AppSidebar';
import { ROUTES } from '@/config/routes';
import { ADMIN_NAV_ITEMS } from '@/modules/shared/constants/navigation';

export function AdminLayout() {
  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      <AppSidebar items={ADMIN_NAV_ITEMS} panelLabel="Organization Admin" />
      <div className="flex flex-1 flex-col min-w-0">
        <AppHeader settingsPath={ROUTES.ADMIN.SETTINGS} />
        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
