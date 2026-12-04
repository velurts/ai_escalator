import { Outlet } from 'react-router-dom';
import { AppHeader } from '@/components/layout/AppHeader';
import { AppSidebar } from '@/components/layout/AppSidebar';
import { USER_NAV_ITEMS } from '@/constants/navigation';

export function UserLayout() {
  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      <AppSidebar items={USER_NAV_ITEMS} panelLabel="Customer Portal" />
      <div className="flex flex-1 flex-col min-w-0">
        <AppHeader isAdmin={false} />
        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
