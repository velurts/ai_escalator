import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Building2, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/modules/shared/components/ui/button';
import { ConfirmDialog } from '@/modules/shared/components/common/ConfirmDialog';
import { EmptyState } from '@/modules/shared/components/common/EmptyState';
import { ROUTES } from '@/config/routes';
import { queryClient } from '@/modules/shared/queries/queryClient';
import { authService } from '@/modules/shared/services/authService';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { clearSession, setSelectedOrgId } from '@/redux/slices/authSlice';
import logo from '@/assets/icons/aiescalator_logo.svg';

export function AdminSelectOrganizationPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const selectedOrgId = useAppSelector((s) => s.auth.selectedOrgId);

  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const orgs = useMemo(() => user?.orgs ?? [], [user?.orgs]);

  useEffect(() => {
    if (orgs.length === 1) {
      dispatch(setSelectedOrgId(orgs[0].id));
      navigate(ROUTES.ADMIN.DASHBOARD, { replace: true });
    }
  }, [orgs, dispatch, navigate]);

  const handleSelectOrg = (orgId: string) => {
    if (selectedOrgId !== orgId) {
      queryClient.clear();
    }
    dispatch(setSelectedOrgId(orgId));
    navigate(ROUTES.ADMIN.DASHBOARD, { replace: true });
  };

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
    <div className="min-h-screen bg-[#F8FAFC]">
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[#E2E8F0] bg-white px-4 sm:px-8">
        <div className="flex items-center gap-2.5">
          <img src={logo} alt="" className="h-9 w-9" />
          <div className="min-w-0">
            <p className="text-[15px] font-bold tracking-tight text-slate-900">AI Escalator</p>
            <p className="text-xs font-semibold text-[#123B32]">Organization Admin</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {user?.fullName && (
            <span className="hidden text-sm font-semibold text-slate-700 sm:inline">
              {user.fullName}
            </span>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setLogoutConfirmOpen(true)}
          >
            <LogOut className="h-4 w-4 text-red-600" />
            Logout
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Select Organization
          </h1>
        </div>

        {orgs.length === 0 ? (
          <EmptyState
            title="No organizations assigned"
            description="Contact your super administrator to assign an organization."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {orgs.map((org) => {
              const isSelected = selectedOrgId === org.id;
              return (
                <button
                  key={org.id}
                  type="button"
                  onClick={() => handleSelectOrg(org.id)}
                  className={`group flex flex-col justify-between rounded-[14px] border bg-white p-5 text-left shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#123B32] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#123B32] cursor-pointer ${
                    isSelected ? 'border-[#123B32] ring-1 ring-[#123B32]/20' : 'border-[#E2E8F0]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-emerald-50 text-[#123B32] transition-colors group-hover:bg-[#123B32] group-hover:text-white">
                      <Building2 className="h-5 w-5" />
                    </span>
                    <span
                      className={`inline-flex shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                        org.isActive
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-slate-300 bg-slate-100 text-slate-600'
                      }`}
                    >
                      {org.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-3">
                    <p className="truncate text-base font-bold text-slate-900" title={org.name}>
                      {org.name}
                    </p>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#123B32]" />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </main>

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
    </div>
  );
}
