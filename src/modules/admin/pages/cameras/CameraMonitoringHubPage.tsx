import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/modules/shared/components/ui/tabs';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { ROUTES } from '@/config/routes';
import { CamerasPage } from '@/modules/shared/pages/cameras/CamerasPage';
import { CameraStatusPage } from '@/modules/shared/pages/cameras/CameraStatusPage';
import { LiveMonitoringPage } from '@/modules/shared/pages/monitoring/LiveMonitoringPage';
import type { EquipmentTypeFilter } from '@/modules/shared/types';

interface CameraMonitoringHubPageProps {
  defaultTab?: 'live' | 'list' | 'status';
  defaultEquipmentType?: EquipmentTypeFilter;
}

export function CameraMonitoringHubPage({
  defaultTab = 'live',
  defaultEquipmentType = 'ALL',
}: CameraMonitoringHubPageProps) {
  const [activeTab, setActiveTab] = useState<'live' | 'list' | 'status'>(defaultTab);

  return (
    <Tabs
      value={activeTab}
      onValueChange={(v) => setActiveTab(v as 'live' | 'list' | 'status')}
      className="space-y-5"
    >
      <PageHeader
        title="Camera Monitoring"
        description="View all live Lift & Escalator camera feeds, inspect camera details, and monitor operational status."
        breadcrumbs={[
          { label: 'Dashboard', to: ROUTES.ADMIN.DASHBOARD },
          { label: 'Camera Monitoring' },
        ]}
        actions={
          <TabsList>
            <TabsTrigger value="live">All Camera View</TabsTrigger>
            <TabsTrigger value="list">Camera List</TabsTrigger>
            <TabsTrigger value="status">Camera Status</TabsTrigger>
          </TabsList>
        }
      />

      <TabsContent value="live" className="mt-0">
        <LiveMonitoringPage
          isAdmin={false}
          defaultLayout="4"
          defaultEquipmentType={defaultEquipmentType}
          embedded
        />
      </TabsContent>

      <TabsContent value="list" className="mt-0">
        <CamerasPage panelMode="admin" embedded />
      </TabsContent>

      <TabsContent value="status" className="mt-0">
        <CameraStatusPage embedded />
      </TabsContent>
    </Tabs>
  );
}
