// Awaits backend reports & exports module.
import { ComingSoon } from '@/modules/shared/components/common/ComingSoon';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';

type ReportTab = 'camera-status' | 'fault-history' | 'alerts' | 'sites' | 'organizations';

export function ReportsPage({
  title = 'Reports & Exports',
}: {
  isAdmin?: boolean;
  defaultTab?: ReportTab;
  title?: string;
}) {
  return (
    <div className="space-y-6">
      <PageHeader title={title} hideRefresh />
      <ComingSoon title={title} />
    </div>
  );
}
