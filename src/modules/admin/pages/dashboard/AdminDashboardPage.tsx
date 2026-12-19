import { ArrowRight, Building2, Camera, MapPin, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/modules/shared/components/ui/button';
import { AlertDashboardSection } from '@/modules/shared/components/alerts/AlertDashboardSection';
import { DataTable, type ColumnDef } from '@/modules/shared/components/common/DataTable';
import { ErrorState } from '@/modules/shared/components/common/ErrorState';
import { LoadingSkeleton } from '@/modules/shared/components/common/LoadingSkeleton';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { StatCard } from '@/modules/shared/components/common/StatCard';
import { StatusBadge } from '@/modules/shared/components/common/StatusBadge';
import { ROUTES } from '@/config/routes';
import { useDevices } from '@/modules/shared/queries/deviceQueries';
import { usePlaces } from '@/modules/shared/queries/placeQueries';
import { useUsers } from '@/modules/shared/queries/userQueries';
import { useAppSelector } from '@/redux/hooks';
import type { Device } from '@/modules/shared/types';
import { getReadableErrorMessage } from '@/modules/shared/utils/errorHandler';
import { formatRelativeTime } from '@/modules/shared/utils/formatters';

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const user = useAppSelector((s) => s.auth.user);
  const selectedOrgId = useAppSelector((s) => s.auth.selectedOrgId) ?? '';
  const activeOrg = (user?.orgs ?? []).find((o) => o.id === selectedOrgId) ?? null;

  const placesQuery = usePlaces(
    { page: 1, limit: 1, status: 'all', orgId: selectedOrgId },
    Boolean(selectedOrgId)
  );
  const usersQuery = useUsers(
    { page: 1, limit: 1, status: 'all', orgId: selectedOrgId },
    Boolean(selectedOrgId)
  );
  const devicesQuery = useDevices(
    { page: 1, limit: 5, status: 'ASSIGNED', orgId: selectedOrgId },
    Boolean(selectedOrgId)
  );

  const isLoading = placesQuery.isLoading || usersQuery.isLoading || devicesQuery.isLoading;

  const firstError = placesQuery.error ?? usersQuery.error ?? devicesQuery.error;
  const isError = placesQuery.isError || usersQuery.isError || devicesQuery.isError;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Admin Dashboard" />
        <LoadingSkeleton rows={6} />
      </div>
    );
  }

  if (isError) {
    return (
      <ErrorState
        message={getReadableErrorMessage(firstError, 'Unable to load dashboard summary.')}
        onRetry={() => {
          void Promise.all([
            placesQuery.refetch(),
            usersQuery.refetch(),
            devicesQuery.refetch(),
          ]);
        }}
      />
    );
  }

  const devices = devicesQuery.data?.items ?? [];
  const totalPlaces = placesQuery.data?.total ?? 0;
  const totalUsers = usersQuery.data?.total ?? 0;
  const totalDevices = devicesQuery.data?.total ?? 0;

  const deviceColumns: ColumnDef<Device>[] = [
    {
      key: 'serialNo',
      header: 'Device',
      render: (device) => (
        <div>
          <p className="font-semibold text-slate-900">{device.name || device.serialNo}</p>
          <p className="font-mono text-[13px] text-slate-600">{device.serialNo}</p>
        </div>
      ),
    },
    {
      key: 'location',
      header: 'Organization & Location',
      render: (device) =>
        device.currentAssignment ? (
          <div>
            <p className="text-[15px] font-medium text-slate-900">
              {device.currentAssignment.org.name}
            </p>
            <p className="text-[13px] text-slate-600">
              {device.currentAssignment.place.name} ({device.currentAssignment.place.type})
            </p>
          </div>
        ) : (
          <span className="text-[14px] text-slate-500">Unassigned</span>
        ),
    },
    {
      key: 'lastSeenAt',
      header: 'Last Seen',
      render: (device) => (
        <span className="text-[14px] text-slate-600">
          {device.lastSeenAt ? formatRelativeTime(device.lastSeenAt) : 'Never'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (device) => <StatusBadge status={device.status} />,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={activeOrg ? activeOrg.name : 'Admin Dashboard'} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="Locations"
          value={totalPlaces}
          icon={<MapPin className="h-5 w-5" />}
          accentColor="accent"
          onClick={() => navigate(ROUTES.ADMIN.ORGANIZATION_DETAILS(selectedOrgId))}
        />
        <StatCard
          title="Users"
          value={totalUsers}
          icon={<Users className="h-5 w-5" />}
          accentColor="primary"
          onClick={() => navigate(ROUTES.ADMIN.USERS)}
        />
        <StatCard
          title="Assigned Devices"
          value={totalDevices}
          icon={<Camera className="h-5 w-5" />}
          accentColor="secondary"
          onClick={() => navigate(ROUTES.ADMIN.CAMERAS)}
        />
      </div>

      <AlertDashboardSection panelMode="admin" fixedOrgId={selectedOrgId} />

      {activeOrg && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border border-[#E2E8F0] bg-white p-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-emerald-50 text-[#123B32]">
              <Building2 className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[15px] font-bold text-slate-900">{activeOrg.name}</p>
              <StatusBadge status={activeOrg.isActive ? 'Active' : 'Inactive'} />
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(ROUTES.ADMIN.ORGANIZATION_DETAILS(activeOrg.id))}
          >
            View Organization
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      )}

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900">Assigned Devices</h2>
          <Button variant="outline" size="sm" onClick={() => navigate(ROUTES.ADMIN.CAMERAS)}>
            View All
          </Button>
        </div>
        <DataTable
          data={devices}
          columns={deviceColumns}
          keyExtractor={(device) => device.id}
          onRowClick={(device) => navigate(ROUTES.ADMIN.CAMERA_DETAILS(device.id))}
          emptyTitle="No devices assigned to this organization"
        />
      </div>
    </div>
  );
}
