import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/modules/shared/components/ui/card';
import { Label } from '@/modules/shared/components/ui/label';
import { Switch } from '@/modules/shared/components/ui/switch';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { SuccessDialog } from '@/modules/shared/components/common/SuccessDialog';
import { ROUTES } from '@/config/routes';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { updateNotificationPreferences } from '@/redux/slices/notificationSlice';

export function UserSettingsPage() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const prefs = useAppSelector((s) => s.notification);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile & Settings"
        description="Manage your account details and notification preferences."
        breadcrumbs={[
          { label: 'Dashboard', to: ROUTES.USER.DASHBOARD },
          { label: 'Profile & Settings' },
        ]}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Account Profile</CardTitle>
            <CardDescription>Assigned organization and role information</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-sm">
            <div className="rounded-[8px] border border-[#E2E8F0] p-3">
              <p className="text-xs text-slate-500">Full Name</p>
              <p className="font-semibold text-slate-900">{user?.fullName}</p>
            </div>
            <div className="rounded-[8px] border border-[#E2E8F0] p-3">
              <p className="text-xs text-slate-500">Username</p>
              <p className="font-semibold text-slate-900">@{user?.username}</p>
            </div>
            <div className="rounded-[8px] border border-[#E2E8F0] p-3">
              <p className="text-xs text-slate-500">Organization</p>
              <p className="font-semibold text-slate-900">{user?.organizationName}</p>
            </div>
            <div className="rounded-[8px] border border-[#E2E8F0] p-3">
              <p className="text-xs text-slate-500">Role</p>
              <p className="font-semibold text-slate-900">{user?.role}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Notification Preferences</CardTitle>
            <CardDescription>Customize how you receive camera alerts</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Email Alert Digests</Label>
                <p className="text-xs text-slate-500">Receive summary emails for resolved &amp; active faults</p>
              </div>
              <Switch
                checked={prefs.emailAlerts}
                onCheckedChange={(checked) => {
                  dispatch(updateNotificationPreferences({ emailAlerts: checked }));
                  setSuccessMessage('Email alert preferences updated successfully.');
                }}
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label>Critical Push Alerts</Label>
                <p className="text-xs text-slate-500">Immediate in-app notification for critical detections</p>
              </div>
              <Switch
                checked={prefs.criticalPushAlerts}
                onCheckedChange={(checked) => {
                  dispatch(updateNotificationPreferences({ criticalPushAlerts: checked }));
                  setSuccessMessage('Critical push alert preferences updated successfully.');
                }}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <SuccessDialog
        open={Boolean(successMessage)}
        onOpenChange={(open) => !open && setSuccessMessage(null)}
        title="Preferences Updated"
        message={successMessage ?? ''}
      />
    </div>
  );
}
