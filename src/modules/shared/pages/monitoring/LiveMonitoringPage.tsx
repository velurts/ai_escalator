import { AdminLiveMonitoringView } from '@/modules/admin/pages/cameras/AdminLiveMonitoringView';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { ROUTES } from '@/config/routes';
import type { EquipmentTypeFilter } from '@/modules/shared/types';

interface LiveMonitoringPageProps {
  isAdmin?: boolean;
  defaultLayout?: '1' | '4' | '9' | '16';
  defaultEquipmentType?: EquipmentTypeFilter;
  embedded?: boolean;
}

export function LiveMonitoringPage({
  defaultEquipmentType = 'ALL',
  embedded = false,
}: LiveMonitoringPageProps) {
  if (embedded) {
    return (
      <AdminLiveMonitoringView
        panelMode="user"
        defaultEquipmentType={defaultEquipmentType}
      />
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Live Monitoring"
        breadcrumbs={[
          { label: 'Dashboard', to: ROUTES.USER.DASHBOARD },
          { label: 'Live Monitoring' },
        ]}
      />
      <AdminLiveMonitoringView
        panelMode="user"
        defaultEquipmentType={defaultEquipmentType}
      />
    </div>
  );
}
