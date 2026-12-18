// Awaits backend live monitoring & stream relay module.
import { ComingSoon } from '@/modules/shared/components/common/ComingSoon';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import type { EquipmentTypeFilter } from '@/modules/shared/types';

interface LiveMonitoringPageProps {
  isAdmin?: boolean;
  defaultLayout?: '1' | '4' | '9' | '16';
  defaultEquipmentType?: EquipmentTypeFilter;
  embedded?: boolean;
}

export function LiveMonitoringPage({
  embedded = false,
}: LiveMonitoringPageProps) {
  if (embedded) {
    return <ComingSoon title="Live Monitoring" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Live Monitoring" />
      <ComingSoon title="Live Monitoring" />
    </div>
  );
}
