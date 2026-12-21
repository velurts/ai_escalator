import { ArrowLeft, Camera, ExternalLink, MapPin, ShieldCheck, Users } from 'lucide-react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/modules/shared/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/modules/shared/components/ui/card';
import { ErrorState } from '@/modules/shared/components/common/ErrorState';
import { LoadingSkeleton } from '@/modules/shared/components/common/LoadingSkeleton';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { StatCard } from '@/modules/shared/components/common/StatCard';
import { StatusBadge } from '@/modules/shared/components/common/StatusBadge';
import { ROUTES } from '@/config/routes';
import { useOrganization } from '@/modules/super-admin/queries/organizationQueries';
import { getOrganizationErrorMessage } from '@/modules/super-admin/services/organizationService';
import { normalizeApiError } from '@/modules/shared/utils/errorHandler';
import { formatDate, formatDateTime } from '@/modules/shared/utils/formatters';
import { useAppSelector } from '@/redux/hooks';

export function OrganizationDetailsPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const currentUser = useAppSelector((s) => s.auth.user);
  const selectedOrgId = useAppSelector((s) => s.auth.selectedOrgId);
  const isSuperAdmin = currentUser?.role === 'Super Admin';
  const isOrgAdmin = currentUser?.role === 'Admin';
  const orgsRoute = isSuperAdmin ? ROUTES.SUPER_ADMIN.ORGANIZATIONS : ROUTES.ADMIN.DASHBOARD;
  const dashboardRoute = isSuperAdmin ? ROUTES.SUPER_ADMIN.DASHBOARD : ROUTES.ADMIN.DASHBOARD;

  const isAdminOrgBlocked =
    isOrgAdmin &&
    (!id ||
      id !== selectedOrgId ||
      !(currentUser?.orgs ?? []).some((o) => String(o.id) === String(id)));

  const { data: org, isLoading, isError, error, refetch } = useOrganization(
    id,
    !isAdminOrgBlocked
  );

  if (isAdminOrgBlocked) {
    return <Navigate to={ROUTES.FORBIDDEN} replace />;
  }

  if (isLoading) return <LoadingSkeleton rows={6} />;
  if (isError || !org) {
    const normalized = normalizeApiError(error, 'Unable to load organization details.');
    if (normalized.status === 404 || normalized.status === 403) {
      return (
        <div className="space-y-4">
          <ErrorState
            title="Organization not found"
            message="This organization does not exist or is not assigned to your account."
          />
          <div className="flex justify-center">
            <Button variant="outline" onClick={() => navigate(orgsRoute)}>
              <ArrowLeft className="h-4 w-4" />
              Back to Organizations
            </Button>
          </div>
        </div>
      );
    }
    return (
      <ErrorState
        message={getOrganizationErrorMessage(error, 'Unable to load organization details.')}
        onRetry={() => void refetch()}
      />
    );
  }

  const places = org.places ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title={org.name}
        description={`Created ${formatDate(org.createdAt)}`}
        breadcrumbs={
          isSuperAdmin
            ? [
                { label: 'Dashboard', to: dashboardRoute },
                { label: 'Organizations', to: orgsRoute },
                { label: org.name },
              ]
            : [
                { label: 'Dashboard', to: dashboardRoute },
                { label: org.name },
              ]
        }
        actions={
          isSuperAdmin ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" onClick={() => navigate(ROUTES.SUPER_ADMIN.CAMERAS)}>
                <ExternalLink className="h-4 w-4" />
                Manage Devices
              </Button>
              <Button variant="outline" onClick={() => navigate(orgsRoute)}>
                <ArrowLeft className="h-4 w-4" />
                Back to Organizations
              </Button>
            </div>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Places"
          value={org.totalPlaces ?? places.length}
          icon={<MapPin className="h-5 w-5" />}
          accentColor="accent"
        />
        <StatCard
          title="Total Users"
          value={org.totalUsers ?? 0}
          icon={<Users className="h-5 w-5" />}
          accentColor="primary"
        />
        <StatCard
          title="Total Admins"
          value={org.totalAdmins ?? 0}
          icon={<ShieldCheck className="h-5 w-5" />}
          accentColor="primary"
        />
        <StatCard
          title="Active Devices"
          value={org.activeDevices ?? 0}
          icon={<Camera className="h-5 w-5" />}
          accentColor="secondary"
        />
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="font-semibold text-slate-700">Organization Profile</CardTitle>
          <StatusBadge status={org.status} />
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-sm">
          <div>
            <p className="text-xs font-medium text-slate-500">Contact Person</p>
            <p className="font-semibold text-slate-900">{org.contactPerson}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Phone</p>
            <p className="font-semibold text-slate-900">{org.phone}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Address</p>
            <p className="font-semibold text-slate-900">{org.address}</p>
          </div>
        </CardContent>
      </Card>

      <div className={`grid grid-cols-1 gap-4 ${isSuperAdmin ? 'lg:grid-cols-2' : ''}`}>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="font-semibold text-slate-700">Locations ({places.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {places.length > 0 ? (
              places.map((place) => (
                <div
                  key={place.id}
                  className="flex flex-col gap-2 rounded-[8px] border border-[#E2E8F0] p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900">{place.name}</p>
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-800">
                        {place.type}
                      </span>
                      {place.underMaintenance && (
                        <span className="rounded bg-amber-50 border border-amber-200 px-2 py-0.5 text-xs font-semibold text-amber-800">
                          Maintenance
                          {place.maintenanceSince
                            ? ` since ${formatDateTime(place.maintenanceSince)}`
                            : ''}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">
                      {[place.address, place.city].filter(Boolean).join(', ') || 'No address'} •{' '}
                      {place.activeDevices} active{' '}
                      {place.activeDevices === 1 ? 'device' : 'devices'}
                    </p>
                  </div>
                  <StatusBadge status={place.isActive ? 'Active' : 'Inactive'} />
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-400">No locations in this organization.</p>
            )}
          </CardContent>
        </Card>

        {isSuperAdmin && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="font-semibold text-slate-700">Devices ({org.activeDevices ?? 0} Active)</CardTitle>
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate(ROUTES.SUPER_ADMIN.CAMERAS)}
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Go to Devices
              </Button>
            </CardHeader>
            <CardContent className="space-y-2 text-xs text-slate-600">
              <p>
                Devices are created, assigned, and managed centrally on the Devices page.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
