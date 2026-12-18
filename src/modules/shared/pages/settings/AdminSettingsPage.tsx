import { Card, CardContent, CardHeader, CardTitle } from '@/modules/shared/components/ui/card';
import { ComingSoon } from '@/modules/shared/components/common/ComingSoon';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { env } from '@/config/env';
import { ROUTES } from '@/config/routes';

export function AdminSettingsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Settings"
        breadcrumbs={[{ label: 'Dashboard', to: ROUTES.ADMIN.DASHBOARD }, { label: 'Settings' }]}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Connection Configuration</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="rounded-[8px] border border-[#E2E8F0] bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Backend Base URL</p>
              <p className="font-mono text-xs text-slate-800">{env.apiBaseUrl}</p>
            </div>
            <div className="rounded-[8px] border border-[#E2E8F0] bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Application Name</p>
              <p className="text-xs font-semibold text-slate-900">{env.appName}</p>
            </div>
          </CardContent>
        </Card>

        {/* Awaits backend monitoring & alert preferences module */}
        <ComingSoon title="Monitoring & Alert Preferences" />
      </div>
    </div>
  );
}
