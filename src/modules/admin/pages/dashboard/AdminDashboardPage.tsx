import { Building2, Camera, MapPin, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/modules/shared/components/ui/button';
import { ComingSoon } from '@/modules/shared/components/common/ComingSoon';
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
import { useOrganizations } from '@/modules/super-admin/queries/organizationQueries';
import type { Device, Organization } from '@/modules/shared/types';
import { getReadableErrorMessage } from '@/modules/shared/utils/errorHandler';
import { formatRelativeTime } from '@/modules/shared/utils/formatters';

export function AdminDashboardPage() {
  const navigate = useNavigate();

  const orgsQuery = useOrganizations({ page: 1, pageSize: 5, status: 'all' });
  const placesQuery = usePlaces({ page: 1, limit: 1, status: 'all' });
  const usersQuery = useUsers({ page: 1, limit: 1, status: 'all' });
  const devicesQuery = useDevices({ page: 1, limit: 5, status: 'all' });

  const isLoading =
    orgsQuery.isLoading ||
    placesQuery.isLoading ||
    usersQuery.isLoading ||
    devicesQuery.isLoading;

  const firstError =
    orgsQuery.error ?? placesQuery.error ?? usersQuery.error ?? devicesQuery.error;
  const isError =
    orgsQuery.isError || placesQuery.isError || usersQuery.isError || devicesQuery.isError;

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
            orgsQuery.refetch(),
            placesQuery.refetch(),
            usersQuery.refetch(),
            devicesQuery.refetch(),
          ]);
        }}
      />
    );
  }

  const orgs = orgsQuery.data?.items ?? [];
  const devices = devicesQuery.data?.items ?? [];
  const totalOrgs = orgsQuery.data?.total ?? 0;
  const totalPlaces = placesQuery.data?.total ?? 0;
  const totalUsers = usersQuery.data?.total ?? 0;
  const totalDevices = devicesQuery.data?.total ?? 0;

  const orgColumns: ColumnDef<Organization>[] = [
    {
      key: 'name',
      header: 'Organization',
      render: (org) => <span className="font-semibold text-slate-900">{org.name}</span>,
    },
    {
      key: 'placesCount',
      header: 'Locations',
      render: (org) => {
        const count = org.placesCount ?? org.places?.length ?? 0;
        return (
          <span className="text-xs font-medium text-slate-700">
            {count} {count === 1 ? 'Location' : 'Locations'}
          </span>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (org) => <StatusBadge status={org.status} />,
    },
  ];

  const deviceColumns: ColumnDef<Device>[] = [
    {
      key: 'serialNo',
      header: 'Device',
      render: (device) => (
        <div>
          <p className="font-semibold text-slate-900">{device.name || device.serialNo}</p>
          <p className="font-mono text-xs text-slate-500">{device.serialNo}</p>
        </div>
      ),
    },
    {
      key: 'location',
      header: 'Organization & Location',
      render: (device) =>
        device.currentAssignment ? (
          <div>
            <p className="text-xs font-medium text-slate-900">
              {device.currentAssignment.org.name}
            </p>
            <p className="text-xs text-slate-500">
              {device.currentAssignment.place.name} ({device.currentAssignment.place.type})
            </p>
          </div>
        ) : (
          <span className="text-xs text-slate-400">Unassigned</span>
        ),
    },
    {
      key: 'lastSeenAt',
      header: 'Last Seen',
      render: (device) => (
        <span className="text-xs text-slate-600">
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
      <PageHeader title="Admin Dashboard" />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Assigned Organizations"
          value={totalOrgs}
          icon={<Building2 className="h-5 w-5" />}
          accentColor="primary"
          onClick={() => navigate(ROUTES.ADMIN.ORGANIZATIONS)}
        />
        <StatCard
          title="Locations"
          value={totalPlaces}
          icon={<MapPin className="h-5 w-5" />}
          accentColor="accent"
          onClick={() => navigate(ROUTES.ADMIN.PLACES)}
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

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Awaits backend alerts module */}
        <ComingSoon title="Alerts & Faults" />
        {/* Awaits backend analytics module */}
        <ComingSoon title="Monitoring Analytics" />
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900">Assigned Organizations</h2>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(ROUTES.ADMIN.ORGANIZATIONS)}
          >
            View All
          </Button>
        </div>
        <DataTable
          data={orgs}
          columns={orgColumns}
          keyExtractor={(org) => org.id}
          onRowClick={(org) => navigate(ROUTES.ADMIN.ORGANIZATION_DETAILS(org.id))}
          emptyTitle="No organizations assigned"
        />
      </div>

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
          emptyTitle="No devices assigned to your organizations"
        />
      </div>
    </div>
  );
}
