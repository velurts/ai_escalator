// Awaits backend faults & detection history module.
import { ComingSoon } from '@/modules/shared/components/common/ComingSoon';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';

interface FaultsPageProps {
  isAdmin?: boolean;
  defaultSeverity?: string;
  title?: string;
}

export function FaultsPage({ title = 'Fault Monitoring' }: FaultsPageProps) {
  return (
    <div className="space-y-6">
      <PageHeader title={title} />
      <ComingSoon title={title} />
    </div>
  );
}
