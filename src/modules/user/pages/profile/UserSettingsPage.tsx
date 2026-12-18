import { Card, CardContent, CardHeader, CardTitle } from '@/modules/shared/components/ui/card';
import { ComingSoon } from '@/modules/shared/components/common/ComingSoon';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { ROUTES } from '@/config/routes';
import { useAppSelector } from '@/redux/hooks';

export function UserSettingsPage() {
  const user = useAppSelector((s) => s.auth.user);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile & Settings"
        breadcrumbs={[
          { label: 'Dashboard', to: ROUTES.USER.DASHBOARD },
          { label: 'Profile & Settings' },
        ]}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Account Profile</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-sm">
            <div className="rounded-[8px] border border-[#E2E8F0] p-3">
              <p className="text-xs text-slate-500">Full Name</p>
              <p className="font-semibold text-slate-900">{user?.fullName || '—'}</p>
            </div>
            <div className="rounded-[8px] border border-[#E2E8F0] p-3">
              <p className="text-xs text-slate-500">Username</p>
              <p className="font-semibold text-slate-900">
                {user?.username ? `@${user.username}` : '—'}
              </p>
            </div>
            <div className="rounded-[8px] border border-[#E2E8F0] p-3">
              <p className="text-xs text-slate-500">Organization</p>
              <p className="font-semibold text-slate-900">{user?.organizationName || '—'}</p>
            </div>
            <div className="rounded-[8px] border border-[#E2E8F0] p-3">
              <p className="text-xs text-slate-500">Role</p>
              <p className="font-semibold text-slate-900">{user?.role || '—'}</p>
            </div>
          </CardContent>
        </Card>

        {/* Awaits backend user notification preferences update module */}
        <ComingSoon title="Notification Preferences" />
      </div>
    </div>
  );
}
