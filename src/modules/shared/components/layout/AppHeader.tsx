import { useState } from 'react';
import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu';
import {
  KeyRound,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  User as UserIcon,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ChangePasswordDialog } from '@/modules/shared/components/common/ChangePasswordDialog';
import { ConfirmDialog } from '@/modules/shared/components/common/ConfirmDialog';
import { ROUTES } from '@/config/routes';
import { useAuth } from '@/modules/shared/hooks/useAuth';
import { queryClient } from '@/modules/shared/queries/queryClient';
import { authService } from '@/modules/shared/services/authService';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { clearSession } from '@/redux/slices/authSlice';
import { setMobileMenuOpen, toggleSidebar } from '@/redux/slices/uiSlice';
import rtslogo from '../../../../assets/icons/rts_logo.png';

export function AppHeader() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { user, isUser } = useAuth();
  const collapsed = useAppSelector((s) => s.ui.sidebarCollapsed);

  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await authService.logout().catch(() => undefined);
      queryClient.clear();
      dispatch(clearSession());
      setLogoutConfirmOpen(false);
      navigate(ROUTES.LOGIN, { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#E2E8F0] bg-white px-4 sm:px-6">
      <div className="flex items-center gap-3 flex-1 min-w-0">
        {/* Mobile Menu Trigger */}
        <button
          type="button"
          onClick={() => dispatch(setMobileMenuOpen(true))}
          className="rounded-[8px] p-2 text-slate-600 transition-colors hover:bg-slate-100 lg:hidden cursor-pointer"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* Desktop Sidebar Collapse */}
        <button
          type="button"
          onClick={() => dispatch(toggleSidebar())}
          className="hidden rounded-[8px] p-2 text-slate-500 transition-colors hover:bg-slate-100 lg:inline-flex cursor-pointer"
          aria-label="Toggle sidebar"
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </button>
      </div>

      <div className="flex items-center gap-2">
        {/* Profile Dropdown */}
        <DropdownMenuPrimitive.Root>
          <DropdownMenuPrimitive.Trigger asChild>
            <button
              type="button"
              className="flex items-center gap-2.5 rounded-[8px] px-2.5 py-1.5 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#123B32] cursor-pointer"
            >
              <div className="flex items-center justify-center rounded-full text-xs font-bold text-white">
                <img src={rtslogo} alt="" className="h-10 w-10" />
              </div>
              <div className="hidden text-left sm:block">
                <p className="text-xs font-semibold text-slate-900 leading-tight">
                  {user?.fullName}
                </p>
                <p className="text-[11px] text-slate-500 leading-tight">{user?.role}</p>
              </div>
            </button>
          </DropdownMenuPrimitive.Trigger>

          <DropdownMenuPrimitive.Portal>
            <DropdownMenuPrimitive.Content
              align="end"
              sideOffset={8}
              className="z-40 w-60 origin-top-right rounded-[10px] border border-[#E2E8F0] bg-white p-1.5 shadow-lg focus:outline-none data-[state=open]:animate-dropdown-in data-[state=closed]:animate-dropdown-out"
            >
              <div className="border-b border-[#E2E8F0] px-3 py-2.5">
                <div className="flex items-center gap-2">
                  <UserIcon className="h-4 w-4 text-slate-400 shrink-0" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900">
                      {user?.fullName}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">{user?.role}</p>
                    {isUser && user?.organizationName && (
                      <p className="truncate text-[11px] font-medium text-[#123B32]">
                        {user.organizationName}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-1 space-y-0.5">
                <DropdownMenuPrimitive.Item
                  onSelect={() => setChangePasswordOpen(true)}
                  className="flex w-full items-center gap-2.5 rounded-[8px] px-3 py-2 text-left text-xs font-medium text-slate-700 outline-none transition-colors hover:bg-slate-100 focus:bg-slate-100 cursor-pointer"
                >
                  <KeyRound className="h-4 w-4 text-slate-500" />
                  Change password
                </DropdownMenuPrimitive.Item>
                <DropdownMenuPrimitive.Item
                  onSelect={() => setLogoutConfirmOpen(true)}
                  className="flex w-full items-center gap-2.5 rounded-[8px] px-3 py-2 text-left text-xs font-medium text-red-600 outline-none transition-colors hover:bg-red-50 focus:bg-red-50 cursor-pointer"
                >
                  <LogOut className="h-4 w-4 text-red-500" />
                  Logout
                </DropdownMenuPrimitive.Item>
              </div>
            </DropdownMenuPrimitive.Content>
          </DropdownMenuPrimitive.Portal>
        </DropdownMenuPrimitive.Root>
      </div>

      <ChangePasswordDialog open={changePasswordOpen} onOpenChange={setChangePasswordOpen} />

      <ConfirmDialog
        open={logoutConfirmOpen}
        onOpenChange={setLogoutConfirmOpen}
        title="Confirm Logout"
        description="Are you sure you want to log out of your account?"
        confirmLabel="Logout"
        variant="destructive"
        isLoading={loggingOut}
        onConfirm={() => void handleLogout()}
      />
    </header>
  );
}
