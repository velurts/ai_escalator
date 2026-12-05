import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/modules/shared/components/ui/card';
import { Label } from '@/modules/shared/components/ui/label';
import { Switch } from '@/modules/shared/components/ui/switch';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { SuccessDialog } from '@/modules/shared/components/common/SuccessDialog';
import { env } from '@/config/env';
import { ROUTES } from '@/config/routes';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { setPollingEnabled } from '@/redux/slices/appSlice';
import { updateNotificationPreferences } from '@/redux/slices/notificationSlice';

export function AdminSettingsPage() {
  const dispatch = useAppDispatch();
  const pollingEnabled = useAppSelector((s) => s.app.pollingEnabled);
  const notifPrefs = useAppSelector((s) => s.notification);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Settings"
        description="Configure data provider environment details, polling behavior, and notification preferences."
        breadcrumbs={[{ label: 'Dashboard', to: ROUTES.ADMIN.DASHBOARD }, { label: 'Settings' }]}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>API &amp; Data Provider Configuration</CardTitle>
            <CardDescription>Controlled via environment variables (.env)</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="rounded-[8px] border border-[#E2E8F0] bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Active Data Mode (VITE_DATA_MODE)</p>
              <p className="font-mono font-semibold text-[#123B32] uppercase">{env.dataMode}</p>
            </div>
            <div className="rounded-[8px] border border-[#E2E8F0] bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Backend Base URL (VITE_API_BASE_URL)</p>
              <p className="font-mono text-xs text-slate-800">{env.apiBaseUrl}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Monitoring &amp; Alert Preferences</CardTitle>
            <CardDescription>Client-side UI and polling preferences</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Live Status Polling</Label>
                <p className="text-xs text-slate-500">Automatically refresh camera status &amp; alerts</p>
              </div>
              <Switch
                checked={pollingEnabled}
                onCheckedChange={(checked) => {
                  dispatch(setPollingEnabled(checked));
                  setSuccessMessage(`Live polling ${checked ? 'enabled' : 'paused'} successfully.`);
                }}
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label>Critical Push Notifications</Label>
                <p className="text-xs text-slate-500">Show toast alerts for critical severity events</p>
              </div>
              <Switch
                checked={notifPrefs.criticalPushAlerts}
                onCheckedChange={(checked) => {
                  dispatch(updateNotificationPreferences({ criticalPushAlerts: checked }));
                  setSuccessMessage('Critical push notification preference updated.');
                }}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      <SuccessDialog
        open={Boolean(successMessage)}
        onOpenChange={(open) => !open && setSuccessMessage(null)}
        title="Settings Updated"
        message={successMessage ?? ''}
      />
    </div>
  );
}
