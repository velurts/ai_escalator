// Awaits backend customer dashboard, monitoring, and analytics module.
import { ComingSoon } from '@/modules/shared/components/common/ComingSoon';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';

export function UserDashboardPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Monitoring Dashboard" />
      <ComingSoon title="Monitoring Dashboard" />
    </div>
  );
}
