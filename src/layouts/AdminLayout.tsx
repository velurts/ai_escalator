import { Outlet } from 'react-router-dom';
import { AppHeader } from '@/components/layout/AppHeader';
import { AppSidebar } from '@/components/layout/AppSidebar';
import { ADMIN_NAV_ITEMS } from '@/constants/navigation';

export function AdminLayout() {
  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      <AppSidebar items={ADMIN_NAV_ITEMS} panelLabel="Admin Control Panel" />
      <div className="flex flex-1 flex-col min-w-0">
        <AppHeader isAdmin />
        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
