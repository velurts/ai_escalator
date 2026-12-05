import { Activity, Camera, Eye, GitBranch, MapPin, Users, Wifi, WifiOff } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/modules/shared/components/ui/button';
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
import type { Camera as CameraItem, EquipmentTypeFilter, Site } from '@/modules/shared/types';
import { getReadableErrorMessage } from '@/modules/shared/utils/errorHandler';
import { formatDuration } from '@/modules/shared/utils/formatters';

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

  const cameraColumns: ColumnDef<CameraItem>[] = [
    {
      key: 'name',
      header: 'Camera',
      render: (c) => (
        <div className="min-w-[180px]">
          <p className="font-semibold text-slate-900 whitespace-nowrap">{c.name}</p>
          <p className="text-xs text-slate-500 whitespace-nowrap">{c.referenceId}</p>
        </div>
      ),
    },
    {
      key: 'siteName',
      header: 'Site & Location',
      render: (c) => (
        <div>
          <p className="text-xs font-medium text-slate-800 whitespace-nowrap">{c.siteName}</p>
          <p className="text-xs text-slate-500 max-w-[200px] truncate">{c.location}</p>
        </div>
      ),
    },
    {
      key: 'equipmentType',
      header: 'Equipment',
      render: (c) => <EquipmentBadge equipmentType={c.equipmentType} />,
    },
    {
      key: 'operationalState',
      header: 'Operation',
      render: (c) => <StatusBadge status={c.operationalState ?? 'Idle'} />,
    },
    {
      key: 'equipmentUsageMinutes',
      header: 'Usage / Idle Time',
      render: (c) => (
        <div className="text-xs whitespace-nowrap">
          <p className="font-medium text-emerald-700">
            Run: {formatDuration((c.equipmentUsageMinutes ?? 0) * 60)}
          </p>
          <p className="text-slate-500">
            Idle: {formatDuration((c.equipmentIdleMinutes ?? 0) * 60)}
          </p>
        </div>
      ),
    },
    {
      key: 'connectionStatus',
      header: 'Connection',
      render: (c) => <StatusBadge status={c.connectionStatus} />,
    },
    {
      key: 'actions',
      header: 'Action',
      render: (c) => (
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-xs"
          onClick={(e) => {
            e.stopPropagation();
            navigate(ROUTES.ADMIN.CAMERA_DETAILS(c.id));
          }}
        >
          <Eye className="h-3.5 w-3.5" />
          View
        </Button>
      ),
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
        />
        <StatCard
          title="Total Cameras"
          value={cameras.length}
          subtitle={`${assignedCameras} assigned • ${unassignedCameras} unassigned`}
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
          onClick={() => navigate(ROUTES.ADMIN.CAMERAS)}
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
        />
      </div>

      {/* Camera View List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            Camera View List ({cameras.length})
          </h2>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(ROUTES.ADMIN.CAMERAS)}
          >
            View All Cameras
          </Button>
        </div>
        <DataTable
          data={cameras}
          columns={cameraColumns}
          keyExtractor={(c) => c.id}
          onRowClick={(c) => navigate(ROUTES.ADMIN.CAMERA_DETAILS(c.id))}
          emptyTitle="No cameras found for the selected filter"
        />
      </div>
    </div>
  );
}
