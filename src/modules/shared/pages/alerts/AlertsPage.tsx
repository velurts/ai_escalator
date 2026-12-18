// Awaits backend alerts & incident escalation module.
import { ComingSoon } from '@/modules/shared/components/common/ComingSoon';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';

interface AlertsPageProps {
  isAdmin?: boolean;
  defaultStatus?: string;
  title?: string;
}

export function AlertsPage({ title = 'Alert Management' }: AlertsPageProps) {
  return (
    <div className="space-y-6">
      <PageHeader title={title} />
      <ComingSoon title={title} />
    </div>
  );
}
