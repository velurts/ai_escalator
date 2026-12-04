import { useState } from 'react';
import { Bell, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Search, User as UserIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import { ROUTES } from '@/config/routes';
import { useMarkAllNotificationsRead, useNotifications } from '@/queries/systemQueries';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { clearSession } from '@/store/slices/authSlice';
import { setGlobalSearch } from '@/store/slices/filterSlice';
import { setMobileMenuOpen, toggleSidebar } from '@/store/slices/uiSlice';
import { formatRelativeTime } from '@/utils/formatters';
import { SeverityBadge } from '@/components/common/SeverityBadge';

interface AppHeaderProps {
  isAdmin: boolean;
}

export function AppHeader({ isAdmin }: AppHeaderProps) {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const collapsed = useAppSelector((s) => s.ui.sidebarCollapsed);
  const globalSearch = useAppSelector((s) => s.filter.globalSearch);

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const { data: notifications = [] } = useNotifications();
  const markAllRead = useMarkAllNotificationsRead();
  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleLogout = () => {
    dispatch(clearSession());
    navigate(ROUTES.LOGIN);
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#E2E8F0] bg-white px-4 sm:px-6">
      <div className="flex items-center gap-3 flex-1 min-w-0">
        {/* Mobile Menu Trigger */}
        <button
          type="button"
          onClick={() => dispatch(setMobileMenuOpen(true))}
          className="rounded-[8px] p-2 text-slate-600 hover:bg-slate-100 lg:hidden cursor-pointer"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* Desktop Sidebar Collapse */}
        <button
          type="button"
          onClick={() => dispatch(toggleSidebar())}
          className="hidden rounded-[8px] p-2 text-slate-500 hover:bg-slate-100 lg:inline-flex cursor-pointer"
          aria-label="Toggle sidebar"
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </button>

        {/* Global Search */}
        <div className="relative hidden max-w-md flex-1 sm:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={globalSearch}
            onChange={(e) => dispatch(setGlobalSearch(e.target.value))}
            placeholder="Search cameras, sites, faults, alerts..."
            className="pl-9 bg-slate-50/70"
          />
        </div>
      </div>

      <div className="flex items-center gap-2">
        {/* Notifications Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((p) => !p);
              setProfileOpen(false);
            }}
            className="relative rounded-[8px] p-2 text-slate-600 hover:bg-slate-100 cursor-pointer"
            aria-label="Notifications"
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 rounded-[12px] border border-[#E2E8F0] bg-white shadow-lg z-50">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-3">
                <span className="text-xs font-semibold text-slate-900">Notifications</span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => markAllRead.mutate()}
                    className="text-[11px] font-medium text-[#16A36A] hover:underline cursor-pointer"
                  >
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-[#E2E8F0]">
                {notifications.slice(0, 5).map((n) => (
                  <div
                    key={n.id}
                    className={`p-3 text-xs ${!n.read ? 'bg-emerald-50/40' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-semibold text-slate-900 truncate">{n.title}</span>
                      <SeverityBadge severity={n.severity} />
                    </div>
                    <p className="text-slate-600 line-clamp-2">{n.message}</p>
                    <p className="mt-1 text-[10px] text-slate-400">{formatRelativeTime(n.createdAt)}</p>
                  </div>
                ))}
              </div>
              {!isAdmin && (
                <div className="border-t border-[#E2E8F0] p-2 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      navigate(ROUTES.USER.NOTIFICATIONS);
                    }}
                    className="text-xs font-medium text-[#123B32] hover:underline cursor-pointer"
                  >
                    View all notifications
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Profile Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((p) => !p);
              setNotifOpen(false);
            }}
            className="flex items-center gap-2.5 rounded-[8px] px-2.5 py-1.5 hover:bg-slate-100 cursor-pointer"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#123B32] text-xs font-bold text-white">
              {user?.fullName
                ?.split(' ')
                .map((p) => p[0])
                .slice(0, 2)
                .join('') ?? 'VG'}
            </div>
            <div className="hidden text-left sm:block">
              <p className="text-xs font-semibold text-slate-900 leading-tight">{user?.fullName}</p>
              <p className="text-[11px] text-slate-500 leading-tight">{user?.role}</p>
            </div>
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-[12px] border border-[#E2E8F0] bg-white p-1.5 shadow-lg z-50">
              <div className="border-b border-[#E2E8F0] px-3 py-2 mb-1">
                <p className="text-xs font-semibold text-slate-900">{user?.fullName}</p>
                <p className="truncate text-[11px] text-slate-500">@{user?.username}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  navigate(isAdmin ? ROUTES.ADMIN.SETTINGS : ROUTES.USER.SETTINGS);
                }}
                className="flex w-full items-center gap-2 rounded-[8px] px-3 py-2 text-xs text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <UserIcon className="h-3.5 w-3.5" />
                {isAdmin ? 'Platform Settings' : 'Profile & Settings'}
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2 rounded-[8px] px-3 py-2 text-xs text-red-600 hover:bg-red-50 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
