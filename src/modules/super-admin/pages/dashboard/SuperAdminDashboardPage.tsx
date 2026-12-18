import {
  Building2,
  Camera,
  CheckCircle2,
  MapPin,
  Package,
  RotateCcw,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ComingSoon } from '@/modules/shared/components/common/ComingSoon';
import { ErrorState } from '@/modules/shared/components/common/ErrorState';
import { LoadingSkeleton } from '@/modules/shared/components/common/LoadingSkeleton';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { StatCard } from '@/modules/shared/components/common/StatCard';
import { ROUTES } from '@/config/routes';
import { useDevices } from '@/modules/shared/queries/deviceQueries';
import { usePlaces } from '@/modules/shared/queries/placeQueries';
import { useUsers } from '@/modules/shared/queries/userQueries';
import { useAdmins } from '@/modules/super-admin/queries/adminQueries';
import { useOrganizations } from '@/modules/super-admin/queries/organizationQueries';
import { getReadableErrorMessage } from '@/modules/shared/utils/errorHandler';

export function SuperAdminDashboardPage() {
  const navigate = useNavigate();

  const orgsQuery = useOrganizations({ page: 1, pageSize: 1, status: 'all' });
  const placesQuery = usePlaces({ page: 1, limit: 1, status: 'all' });
  const adminsQuery = useAdmins({ page: 1, limit: 1, status: 'all' });
  const usersQuery = useUsers({ page: 1, limit: 1, status: 'all' });
  const devicesQuery = useDevices({ page: 1, limit: 1, status: 'all' });
  const assignedDevicesQuery = useDevices({ page: 1, limit: 1, status: 'ASSIGNED' });
  const inStockDevicesQuery = useDevices({ page: 1, limit: 1, status: 'IN_STOCK' });
  const returnedDevicesQuery = useDevices({ page: 1, limit: 1, status: 'RETURNED' });

  const isLoading =
    orgsQuery.isLoading ||
    placesQuery.isLoading ||
    adminsQuery.isLoading ||
    usersQuery.isLoading ||
    devicesQuery.isLoading ||
    assignedDevicesQuery.isLoading ||
    inStockDevicesQuery.isLoading ||
    returnedDevicesQuery.isLoading;

  const firstError =
    orgsQuery.error ??
    placesQuery.error ??
    adminsQuery.error ??
    usersQuery.error ??
    devicesQuery.error ??
    assignedDevicesQuery.error ??
    inStockDevicesQuery.error ??
    returnedDevicesQuery.error;

  const isError =
    orgsQuery.isError ||
    placesQuery.isError ||
    adminsQuery.isError ||
    usersQuery.isError ||
    devicesQuery.isError ||
    assignedDevicesQuery.isError ||
    inStockDevicesQuery.isError ||
    returnedDevicesQuery.isError;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Super Admin Dashboard" />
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
            adminsQuery.refetch(),
            usersQuery.refetch(),
            devicesQuery.refetch(),
            assignedDevicesQuery.refetch(),
            inStockDevicesQuery.refetch(),
            returnedDevicesQuery.refetch(),
          ]);
        }}
      />
    );
  }

  const totalOrgs = orgsQuery.data?.total ?? 0;
  const totalPlaces = placesQuery.data?.total ?? 0;
  const totalAdmins = adminsQuery.data?.total ?? 0;
  const totalUsers = usersQuery.data?.total ?? 0;
  const totalDevices = devicesQuery.data?.total ?? 0;
  const assignedDevices = assignedDevicesQuery.data?.total ?? 0;
  const inStockDevices = inStockDevicesQuery.data?.total ?? 0;
  const returnedDevices = returnedDevicesQuery.data?.total ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader title="Super Admin Dashboard" />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Organizations"
          value={totalOrgs}
          icon={<Building2 className="h-5 w-5" />}
          accentColor="primary"
          onClick={() => navigate(ROUTES.SUPER_ADMIN.ORGANIZATIONS)}
        />
        <StatCard
          title="Total Locations"
          value={totalPlaces}
          icon={<MapPin className="h-5 w-5" />}
          accentColor="accent"
          onClick={() => navigate(ROUTES.SUPER_ADMIN.PLACES)}
        />
        <StatCard
          title="Total Admins"
          value={totalAdmins}
          icon={<ShieldCheck className="h-5 w-5" />}
          accentColor="accent"
          onClick={() => navigate(ROUTES.SUPER_ADMIN.USERS)}
        />
        <StatCard
          title="Total Users"
          value={totalUsers}
          icon={<Users className="h-5 w-5" />}
          accentColor="primary"
          onClick={() => navigate(ROUTES.SUPER_ADMIN.USERS)}
        />
        <StatCard
          title="Total Devices"
          value={totalDevices}
          icon={<Camera className="h-5 w-5" />}
          accentColor="primary"
          onClick={() => navigate(ROUTES.SUPER_ADMIN.CAMERAS)}
        />
        <StatCard
          title="Assigned Devices"
          value={assignedDevices}
          icon={<CheckCircle2 className="h-5 w-5" />}
          accentColor="secondary"
          onClick={() => navigate(ROUTES.SUPER_ADMIN.CAMERAS)}
        />
        <StatCard
          title="In-Stock Devices"
          value={inStockDevices}
          icon={<Package className="h-5 w-5" />}
          accentColor="warning"
          onClick={() => navigate(ROUTES.SUPER_ADMIN.CAMERAS)}
        />
        <StatCard
          title="Returned Devices"
          value={returnedDevices}
          icon={<RotateCcw className="h-5 w-5" />}
          accentColor="warning"
          onClick={() => navigate(ROUTES.SUPER_ADMIN.RETURNED_DEVICES)}
        />
      </div>

      {/* Awaits backend live monitoring and telemetry module */}
      <ComingSoon title="Live Camera Health & Telemetry" />
    </div>
  );
}
