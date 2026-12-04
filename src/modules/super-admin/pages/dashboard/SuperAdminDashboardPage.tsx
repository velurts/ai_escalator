import { Activity, ArrowUpDown, Building2, Camera, ShieldCheck, Users, Wifi, WifiOff } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { DataTable, type ColumnDef } from '@/modules/shared/components/common/DataTable';
import { ErrorState } from '@/modules/shared/components/common/ErrorState';
import { LoadingSkeleton } from '@/modules/shared/components/common/LoadingSkeleton';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { StatCard } from '@/modules/shared/components/common/StatCard';
import { StatusBadge } from '@/modules/shared/components/common/StatusBadge';
import { ROUTES } from '@/config/routes';
import { useCameras } from '@/modules/shared/queries/cameraQueries';
import { useAdminDashboard } from '@/modules/shared/queries/dashboardQueries';
import { useOrganizations } from '@/modules/super-admin/queries/organizationQueries';
import { useUsers } from '@/modules/shared/queries/userQueries';
import type { CameraStatus } from '@/modules/shared/types';
import { getReadableErrorMessage } from '@/modules/shared/utils/errorHandler';
import { formatRelativeTime } from '@/modules/shared/utils/formatters';

export function SuperAdminDashboardPage() {
  const navigate = useNavigate();
  const { data, isLoading, isError, error, refetch } = useAdminDashboard();
  const { data: orgsData } = useOrganizations({ pageSize: 100 });
  const { data: usersData } = useUsers({ pageSize: 100 });
  const { data: camerasData } = useCameras({ pageSize: 100 });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Super Admin Dashboard" description="Platform-wide organizations, admins, users, and cameras" />
        <LoadingSkeleton rows={6} />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <ErrorState
        message={getReadableErrorMessage(error, 'Unable to load Super Admin dashboard.')}
        onRetry={() => void refetch()}
      />
    );
  }

  const orgs = orgsData?.items ?? [];
  const users = usersData?.items ?? [];
  const cameras = camerasData?.items ?? [];

  const totalAdmins = users.filter((u) => u.role === 'Admin').length;
  const totalRegularUsers = users.filter((u) => u.role !== 'Super Admin' && u.role !== 'Admin').length;
  const activeCameras = cameras.filter((c) => c.isActive && c.connectionStatus === 'Online').length;
  const inactiveCameras = cameras.length - activeCameras;

  const liftCameras = cameras.filter((c) => c.equipmentType === 'LIFT');
  const liftOnline = liftCameras.filter((c) => c.connectionStatus === 'Online').length;
  const liftOffline = liftCameras.length - liftOnline;

  const escalatorCameras = cameras.filter((c) => c.equipmentType === 'ESCALATOR');
  const escalatorOnline = escalatorCameras.filter((c) => c.connectionStatus === 'Online').length;
  const escalatorOffline = escalatorCameras.length - escalatorOnline;

  const statusColumns: ColumnDef<CameraStatus>[] = [
    {
      key: 'cameraName',
      header: 'Camera',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.cameraName}</p>
          <p className="text-xs text-slate-500">{row.siteName}</p>
        </div>
      ),
    },
    {
      key: 'connectionStatus',
      header: 'Connectivity',
      render: (row) => <StatusBadge status={row.connectionStatus} />,
    },
    {
      key: 'aiProcessingStatus',
      header: 'AI Processing',
      render: (row) => <StatusBadge status={row.aiProcessingStatus} />,
    },
    {
      key: 'uptimePercent',
      header: 'Uptime',
      render: (row) => <span className="text-xs font-medium">{row.uptimePercent}%</span>,
    },
    {
      key: 'lastHeartbeat',
      header: 'Last Heartbeat',
      render: (row) => <span className="text-xs text-slate-500">{formatRelativeTime(row.lastHeartbeat)}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Super Admin Dashboard"
        description="Global platform governance across all organizations, admins, users, and registered cameras."
      />

      {/* 8 Balanced KPI Cards (2x4) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Organizations"
          value={orgs.length}
          subtitle={`${orgs.filter((o) => o.status === 'Active').length} active`}
          icon={<Building2 className="h-5 w-5" />}
          accentColor="primary"
          onClick={() => navigate(ROUTES.SUPER_ADMIN.ORGANIZATIONS)}
        />
        <StatCard
          title="Total Admins"
          value={totalAdmins}
          subtitle="Organization administrators"
          icon={<ShieldCheck className="h-5 w-5" />}
          accentColor="accent"
          onClick={() => navigate(ROUTES.SUPER_ADMIN.USERS)}
        />
        <StatCard
          title="Total Users"
          value={totalRegularUsers}
          subtitle="Site & monitoring users"
          icon={<Users className="h-5 w-5" />}
          accentColor="primary"
          onClick={() => navigate(ROUTES.SUPER_ADMIN.USERS)}
        />
        <StatCard
          title="Total Cameras"
          value={cameras.length}
          subtitle="Registered across organizations"
          icon={<Camera className="h-5 w-5" />}
          accentColor="primary"
          onClick={() => navigate(ROUTES.SUPER_ADMIN.CAMERAS)}
        />
        <StatCard
          title="Active Cameras"
          value={activeCameras}
          icon={<Wifi className="h-5 w-5" />}
          accentColor="secondary"
          onClick={() => navigate(ROUTES.SUPER_ADMIN.CAMERAS)}
        />
        <StatCard
          title="Inactive Cameras"
          value={inactiveCameras}
          icon={<WifiOff className="h-5 w-5" />}
          accentColor="danger"
          onClick={() => navigate(ROUTES.SUPER_ADMIN.CAMERAS)}
        />
        <StatCard
          title="Total Lifts"
          value={liftCameras.length}
          subtitle={`${liftOnline} online • ${liftOffline} offline`}
          icon={<ArrowUpDown className="h-5 w-5" />}
          accentColor="accent"
          onClick={() => navigate(ROUTES.SUPER_ADMIN.CAMERAS)}
        />
        <StatCard
          title="Total Escalators"
          value={escalatorCameras.length}
          subtitle={`${escalatorOnline} online • ${escalatorOffline} offline`}
          icon={<Activity className="h-5 w-5" />}
          accentColor="warning"
          onClick={() => navigate(ROUTES.SUPER_ADMIN.CAMERAS)}
        />
      </div>

      {/* Camera-wise Status Overview */}
      <div className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900">Camera Status Overview</h2>
        <DataTable
          data={data.cameraStatuses.slice(0, 8)}
          columns={statusColumns}
          keyExtractor={(r) => r.cameraId}
          onRowClick={(r) => navigate(ROUTES.SUPER_ADMIN.CAMERA_DETAILS(r.cameraId))}
        />
      </div>
    </div>
  );
}
