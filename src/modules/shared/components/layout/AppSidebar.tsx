import { useState } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { ChevronDown, ChevronRight, LogOut, X } from 'lucide-react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import type { NavGroupItem } from '@/modules/shared/constants/navigation';
import { ConfirmDialog } from '@/modules/shared/components/common/ConfirmDialog';
import { ROUTES } from '@/config/routes';
import { queryClient } from '@/modules/shared/queries/queryClient';
import { authService } from '@/modules/shared/services/authService';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { clearSession } from '@/redux/slices/authSlice';
import { setMobileMenuOpen } from '@/redux/slices/uiSlice';
import { cn } from '@/modules/shared/utils/cn';
import logo from "../../../../assets/icons/aiescalator_logo.svg"

interface AppSidebarProps {
  items: NavGroupItem[];
  panelLabel: string;
}

export function AppSidebar({ items, panelLabel }: AppSidebarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const collapsed = useAppSelector((s) => s.ui.sidebarCollapsed);
  const mobileOpen = useAppSelector((s) => s.ui.mobileMenuOpen);

  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const item of items) {
      if (item.children?.some((c) => location.pathname.startsWith(c.to))) {
        initial[item.id] = true;
      }
    }
    return initial;
  });

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await authService.logout().catch(() => undefined);
      queryClient.clear();
      dispatch(clearSession());
      dispatch(setMobileMenuOpen(false));
      setLogoutConfirmOpen(false);
      navigate(ROUTES.LOGIN, { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#123B32] text-slate-100">
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div>
            <img src={logo} className="w-10" alt="" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-[15px] font-bold tracking-tight text-white">AI Escalator</p>
              <p className="truncate text-xs font-semibold text-emerald-200">{panelLabel}</p>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => dispatch(setMobileMenuOpen(false))}
          className="rounded p-1 text-slate-300 hover:bg-white/10 lg:hidden cursor-pointer"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-4">
        {items.map((item) => {
          const Icon = item.icon;
          if (!item.children) {
            return (
              <NavLink
                key={item.id}
                to={item.to ?? '#'}
                onClick={() => dispatch(setMobileMenuOpen(false))}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-[8px] px-3 py-2.5 text-sm font-semibold transition-colors',
                    isActive
                      ? 'bg-[#16A36A] text-white shadow-xs'
                      : 'text-slate-200/90 hover:bg-white/10 hover:text-white',
                    collapsed && 'justify-center px-2'
                  )
                }
                title={collapsed ? item.label : undefined}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          }

          const isGroupActive = item.children.some((c) => location.pathname === c.to);
          const isOpen = openGroups[item.id] ?? isGroupActive;

          return (
            <div key={item.id} className="space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  if (collapsed && item.children?.[0]) {
                    navigate(item.children[0].to);
                  } else {
                    toggleGroup(item.id);
                  }
                }}
                className={cn(
                  'flex w-full items-center justify-between rounded-[8px] px-3 py-2.5 text-sm font-semibold transition-colors cursor-pointer',
                  isGroupActive
                    ? 'bg-[#1A5246] text-white'
                    : 'text-slate-200/90 hover:bg-white/10 hover:text-white',
                  collapsed && 'justify-center px-2'
                )}
                title={collapsed ? item.label : undefined}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </div>
                {!collapsed &&
                  (isOpen ? (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-300" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-300" />
                  ))}
              </button>

              {!collapsed && isOpen && (
                <div className="ml-4 space-y-0.5 border-l border-white/15 pl-3 py-0.5">
                  {item.children.map((sub) => (
                    <NavLink
                      key={sub.to}
                      to={sub.to}
                      end
                      onClick={() => dispatch(setMobileMenuOpen(false))}
                      className={({ isActive }) =>
                        cn(
                          'block rounded-[6px] px-2.5 py-2 text-[13px] transition-colors',
                          isActive
                            ? 'bg-[#16A36A] font-semibold text-white'
                            : 'text-slate-300 hover:bg-white/10 hover:text-white'
                        )
                      }
                    >
                      {sub.label}
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Logout Footer */}
      <div className="border-t border-white/10 p-3">
        <button
          type="button"
          onClick={() => setLogoutConfirmOpen(true)}
          className={cn(
            'flex w-full items-center gap-3 rounded-[8px] px-3 py-2 text-xs font-medium text-red-200 hover:bg-red-500/20 hover:text-white transition-colors cursor-pointer',
            collapsed && 'justify-center px-2'
          )}
          title="Logout"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 transition-[width] duration-200 ease-out',
          collapsed ? 'w-[72px]' : 'w-[260px]'
        )}
      >
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      <DialogPrimitive.Root
        open={mobileOpen}
        onOpenChange={(open) => dispatch(setMobileMenuOpen(open))}
      >
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] lg:hidden data-[state=open]:animate-overlay-in data-[state=closed]:animate-overlay-out" />
          <DialogPrimitive.Content
            aria-describedby={undefined}
            className="fixed inset-y-0 left-0 z-50 w-[260px] max-w-[85vw] h-full focus:outline-none lg:hidden data-[state=open]:animate-drawer-left-in data-[state=closed]:animate-drawer-left-out"
          >
            <DialogPrimitive.Title className="sr-only">Navigation Menu</DialogPrimitive.Title>
            {sidebarContent}
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>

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
    </>
  );
}
