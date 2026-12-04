import { Activity, Camera, GitBranch, MapPin, Users, Wifi, WifiOff } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Tabs, TabsList, TabsTrigger } from '@/modules/shared/components/ui/tabs';
import { DataTable, type ColumnDef } from '@/modules/shared/components/common/DataTable';
import { EquipmentBadge } from '@/modules/shared/components/common/EquipmentBadge';
import { ErrorState } from '@/modules/shared/components/common/ErrorState';
import { FilterDropdown } from '@/modules/shared/components/common/FilterDropdown';
import { LoadingSkeleton } from '@/modules/shared/components/common/LoadingSkeleton';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { StatCard } from '@/modules/shared/components/common/StatCard';
import { StatusBadge } from '@/modules/shared/components/common/StatusBadge';
import { ROUTES } from '@/config/routes';
import { useEquipmentContext } from '@/modules/shared/hooks/useEquipmentContext';
import { useCameras } from '@/modules/shared/queries/cameraQueries';
import { useOrganization } from '@/modules/super-admin/queries/organizationQueries';
import { useSites } from '@/modules/admin/queries/siteQueries';
import { useUsers } from '@/modules/shared/queries/userQueries';
import { useAppSelector } from '@/redux/hooks';
import type { EquipmentTypeFilter, Site } from '@/modules/shared/types';
import { getReadableErrorMessage } from '@/modules/shared/utils/errorHandler';

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const user = useAppSelector((s) => s.auth.user);
  const orgId = user?.organizationId ?? '';

  const { currentSiteId, availableSites, selectedEquipmentType, setSite, setEquipmentType } =
    useEquipmentContext(false);

  const { data: org } = useOrganization(orgId);
  const { data: sitesData, isLoading: sitesLoading, isError, error, refetch } = useSites({
    organizationId: orgId,
    pageSize: 100,
  });
  const { data: camerasData, isLoading: camsLoading } = useCameras({
    organizationId: orgId,
    siteId: currentSiteId === 'ALL' ? undefined : currentSiteId,
    equipmentType: selectedEquipmentType,
    pageSize: 100,
  });
  const { data: usersData } = useUsers({ organizationId: orgId, pageSize: 100 });

  if (sitesLoading || camsLoading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Organization Dashboard" description="Loading organization metrics..." />
        <LoadingSkeleton rows={6} />
      </div>
    );
  }

  if (isError) {
    return (
      <ErrorState
        message={getReadableErrorMessage(error, 'Unable to load organization dashboard.')}
        onRetry={() => void refetch()}
      />
    );
  }

  const sites = sitesData?.items ?? [];
  const cameras = camerasData?.items ?? [];
  const orgUsers = usersData?.items ?? [];

  const assignedCameras = cameras.filter((c) => Boolean(c.siteId)).length;
  const unassignedCameras = cameras.filter((c) => !c.siteId).length;
  const activeCameras = cameras.filter((c) => c.isActive && c.connectionStatus === 'Online').length;
  const inactiveCameras = cameras.length - activeCameras;
  const liftCount = cameras.filter((c) => c.equipmentType === 'LIFT').length;
  const escalatorCount = cameras.filter((c) => c.equipmentType === 'ESCALATOR').length;

  const siteColumns: ColumnDef<Site>[] = [
    {
      key: 'name',
      header: 'Site',
      render: (s) => (
        <div>
          <p className="font-semibold text-slate-900">{s.name}</p>
          <p className="text-xs text-slate-500">
            {s.city}, {s.state}
          </p>
        </div>
      ),
    },
    {
      key: 'equipmentTypes',
      header: 'Equipment Type',
      render: (s) => <EquipmentBadge equipmentTypes={s.equipmentTypes} />,
    },
    {
      key: 'cameraCount',
      header: 'Assigned Cameras',
      render: (s) => <span className="font-semibold text-slate-800">{s.cameraCount}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (s) => <StatusBadge status={s.status} />,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={org?.name ?? user?.organizationName ?? 'Organization Dashboard'}
        description="Manage sites, camera assignments, Lift & Escalator monitoring, and organization users."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <FilterDropdown
              value={currentSiteId}
              onChange={setSite}
              allLabel="All Sites"
              options={availableSites.map((s) => ({ label: s.name, value: s.id }))}
              className="w-44"
            />
            <Tabs
              value={selectedEquipmentType}
              onValueChange={(v) => setEquipmentType(v as EquipmentTypeFilter)}
            >
              <TabsList>
                <TabsTrigger value="ALL">All</TabsTrigger>
                <TabsTrigger value="LIFT">Lift</TabsTrigger>
                <TabsTrigger value="ESCALATOR">Escalator</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        }
      />

      {/* 8 Balanced KPI Cards (2x4) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Sites"
          value={sites.length}
          subtitle={`${sites.filter((s) => s.status === 'Active').length} active sites`}
          icon={<MapPin className="h-5 w-5" />}
          accentColor="accent"
          onClick={() => navigate(ROUTES.ADMIN.SITES)}
        />
        <StatCard
          title="Total Cameras"
          value={cameras.length}
          subtitle={`${assignedCameras} assigned â€¢ ${unassignedCameras} unassigned`}
          icon={<Camera className="h-5 w-5" />}
          accentColor="primary"
          onClick={() => navigate(ROUTES.ADMIN.CAMERAS)}
        />
        <StatCard
          title="Unassigned Cameras"
          value={unassignedCameras}
          subtitle="Ready for site assignment"
          icon={<GitBranch className="h-5 w-5" />}
          accentColor="warning"
          onClick={() => navigate(ROUTES.ADMIN.CAMERA_ASSIGNMENT)}
        />
        <StatCard
          title="Total Users"
          value={orgUsers.length}
          subtitle="Organization team members"
          icon={<Users className="h-5 w-5" />}
          accentColor="primary"
          onClick={() => navigate(ROUTES.ADMIN.USERS)}
        />
        <StatCard
          title="Active Cameras"
          value={activeCameras}
          icon={<Wifi className="h-5 w-5" />}
          accentColor="secondary"
          onClick={() => navigate(ROUTES.ADMIN.MONITORING)}
        />
        <StatCard
          title="Inactive Cameras"
          value={inactiveCameras}
          icon={<WifiOff className="h-5 w-5" />}
          accentColor="danger"
          onClick={() => navigate(ROUTES.ADMIN.CAMERAS)}
        />
        <StatCard
          title="Lift Cameras"
          value={liftCount}
          icon={<Camera className="h-5 w-5" />}
          accentColor="accent"
          onClick={() => navigate(ROUTES.ADMIN.MONITORING_LIFT)}
        />
        <StatCard
          title="Escalator Cameras"
          value={escalatorCount}
          icon={<Activity className="h-5 w-5" />}
          accentColor="warning"
          onClick={() => navigate(ROUTES.ADMIN.MONITORING_ESCALATOR)}
        />
      </div>

      {/* Site-wise Summary */}
      <div className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900">Site-wise Monitoring Summary</h2>
        <DataTable
          data={sites}
          columns={siteColumns}
          keyExtractor={(s) => s.id}
          onRowClick={(s) => navigate(ROUTES.ADMIN.SITE_DETAILS(s.id))}
        />
      </div>
    </div>
  );
}
