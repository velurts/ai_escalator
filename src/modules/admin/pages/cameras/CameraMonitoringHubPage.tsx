import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/modules/shared/components/ui/tabs';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { ROUTES } from '@/config/routes';
import { AdminLiveMonitoringView } from '@/modules/admin/pages/cameras/AdminLiveMonitoringView';
import { CamerasPage } from '@/modules/shared/pages/cameras/CamerasPage';
import { useAppSelector } from '@/redux/hooks';
import type { EquipmentTypeFilter } from '@/modules/shared/types';

interface CameraMonitoringHubPageProps {
  defaultTab?: 'live' | 'list';
  defaultEquipmentType?: EquipmentTypeFilter;
}

export function CameraMonitoringHubPage({
  defaultTab = 'live',
  defaultEquipmentType = 'ALL',
}: CameraMonitoringHubPageProps) {
  const [activeTab, setActiveTab] = useState<'live' | 'list'>(defaultTab);
  const selectedOrgId = useAppSelector((s) => s.auth.selectedOrgId) ?? '';

  return (
    <Tabs
      value={activeTab}
      onValueChange={(v) => setActiveTab(v as 'live' | 'list')}
      className="space-y-5"
    >
      <PageHeader
        title="Camera Monitoring"
        breadcrumbs={[
          { label: 'Dashboard', to: ROUTES.ADMIN.DASHBOARD },
          { label: 'Camera Monitoring' },
        ]}
        actions={
          <TabsList>
            <TabsTrigger value="live">All Camera View</TabsTrigger>
            <TabsTrigger value="list">Camera List</TabsTrigger>
          </TabsList>
        }
      />

      <TabsContent value="live" className="mt-0">
        <AdminLiveMonitoringView
          key={`live-${selectedOrgId}-${defaultEquipmentType}`}
          orgId={selectedOrgId}
          defaultEquipmentType={defaultEquipmentType}
        />
      </TabsContent>

      <TabsContent value="list" className="mt-0">
        <CamerasPage
          key={`cam-list-${selectedOrgId}`}
          panelMode="admin"
          fixedOrgId={selectedOrgId}
          embedded
        />
      </TabsContent>
    </Tabs>
  );
}
