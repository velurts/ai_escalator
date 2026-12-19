import { AlertDashboardSection } from '@/modules/shared/components/alerts/AlertDashboardSection';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';

export function UserDashboardPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Monitoring Dashboard" />
      <AlertDashboardSection panelMode="user" />
    </div>
  );
}
