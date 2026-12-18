import { useState } from 'react';
import { KeyRound, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Search, User as UserIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ChangePasswordDialog } from '@/modules/shared/components/common/ChangePasswordDialog';
import { ConfirmDialog } from '@/modules/shared/components/common/ConfirmDialog';
import { Input } from '@/modules/shared/components/ui/input';
import { ROUTES } from '@/config/routes';
import { authService } from '@/modules/shared/services/authService';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { clearSession } from '@/redux/slices/authSlice';
import { setGlobalSearch } from '@/redux/slices/filterSlice';
import { setMobileMenuOpen, toggleSidebar } from '@/redux/slices/uiSlice';
import rtslogo from "../../../../assets/icons/rts_logo.png"

interface AppHeaderProps {
  settingsPath?: string;
}

export function AppHeader({ settingsPath }: AppHeaderProps) {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const collapsed = useAppSelector((s) => s.ui.sidebarCollapsed);
  const globalSearch = useAppSelector((s) => s.filter.globalSearch);

  const [profileOpen, setProfileOpen] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  const handleLogout = () => {
    void authService.logout().catch(() => undefined);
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
        {/* Profile Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((p) => !p);
            }}
            className="flex items-center gap-2.5 rounded-[8px] px-2.5 py-1.5 hover:bg-slate-100 cursor-pointer"
          >
            <div className="flex items-center justify-center rounded-full  text-xs font-bold text-white">
              <img src={rtslogo} alt="" className="h-10 w-10" />
            </div>
            <div className="hidden text-left sm:block">
              <p className="text-xs font-semibold text-slate-900 leading-tight">{user?.fullName}</p>
              <p className="text-[11px] text-slate-500 leading-tight">{user?.role}</p>
            </div>
          </button>
        </div>
      </div>

      <ChangePasswordDialog
        open={changePasswordOpen}
        onOpenChange={setChangePasswordOpen}
      />

      <ConfirmDialog
        open={logoutConfirmOpen}
        onOpenChange={setLogoutConfirmOpen}
        title="Confirm Logout"
        description="Are you sure you want to log out of your account?"
        confirmLabel="Logout"
        variant="destructive"
        onConfirm={() => {
          setLogoutConfirmOpen(false);
          handleLogout();
        }}
      />
    </header>
  );
}
