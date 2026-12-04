import { ArrowLeft, Camera, MapPin, Users } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/modules/shared/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/modules/shared/components/ui/card';
import { ErrorState } from '@/modules/shared/components/common/ErrorState';
import { LoadingSkeleton } from '@/modules/shared/components/common/LoadingSkeleton';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { StatCard } from '@/modules/shared/components/common/StatCard';
import { StatusBadge } from '@/modules/shared/components/common/StatusBadge';
import { ROUTES } from '@/config/routes';
import { useCameras } from '@/modules/shared/queries/cameraQueries';
import { useOrganization } from '@/modules/super-admin/queries/organizationQueries';
import { useSites } from '@/modules/admin/queries/siteQueries';
import { useUsers } from '@/modules/shared/queries/userQueries';
import { getReadableErrorMessage } from '@/modules/shared/utils/errorHandler';
import { formatDate } from '@/modules/shared/utils/formatters';

export function OrganizationDetailsPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();

  const { data: org, isLoading, isError, error, refetch } = useOrganization(id);
  const { data: sitesData } = useSites({ organizationId: id, pageSize: 50 });
  const { data: camerasData } = useCameras({ organizationId: id, pageSize: 50 });
  const { data: usersData } = useUsers({ organizationId: id, pageSize: 50 });

  if (isLoading) return <LoadingSkeleton rows={6} />;
  if (isError || !org) {
    return (
      <ErrorState
        message={getReadableErrorMessage(error, 'Unable to load organization details.')}
        onRetry={() => void refetch()}
      />
    );
  }

  const sites = sitesData?.items ?? [];
  const cameras = camerasData?.items ?? [];
  const users = usersData?.items ?? [];
  const onlineCount = cameras.filter((c) => c.connectionStatus === 'Online').length;

  return (
    <div className="space-y-6">
      <PageHeader
        title={org.name}
        description={`Organization ID: ${org.id} â€¢ Created ${formatDate(org.createdAt)}`}
        breadcrumbs={[
          { label: 'Dashboard', to: ROUTES.SUPER_ADMIN.DASHBOARD },
          { label: 'Organizations', to: ROUTES.SUPER_ADMIN.ORGANIZATIONS },
          { label: org.name },
        ]}
        actions={
          <Button variant="outline" onClick={() => navigate(ROUTES.SUPER_ADMIN.ORGANIZATIONS)}>
            <ArrowLeft className="h-4 w-4" />
            Back to Organizations
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard title="Assigned Sites" value={sites.length} icon={<MapPin className="h-5 w-5" />} accentColor="accent" />
        <StatCard
          title="Cameras"
          value={cameras.length}
          subtitle={`${onlineCount} online`}
          icon={<Camera className="h-5 w-5" />}
          accentColor="secondary"
        />
        <StatCard title="Users" value={users.length} icon={<Users className="h-5 w-5" />} accentColor="primary" />
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Organization Profile</CardTitle>
          <StatusBadge status={org.status} />
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-sm">
          <div>
            <p className="text-xs text-slate-500">Contact Person</p>
            <p className="font-medium text-slate-900">{org.contactPerson}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Phone</p>
            <p className="font-medium text-slate-900">{org.phone}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Address</p>
            <p className="font-medium text-slate-900">{org.address}</p>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Sites ({sites.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {sites.map((site) => (
              <div
                key={site.id}
                className="flex items-center justify-between rounded-[8px] border border-[#E2E8F0] p-3"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{site.name}</p>
                  <p className="text-xs text-slate-500">
                    {site.city}, {site.state} â€¢ {site.cameraCount} cameras
                  </p>
                </div>
                <StatusBadge status={site.status} />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Cameras ({cameras.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {cameras.map((cam) => (
              <div
                key={cam.id}
                onClick={() => navigate(ROUTES.SUPER_ADMIN.CAMERA_DETAILS(cam.id))}
                className="flex items-center justify-between rounded-[8px] border border-[#E2E8F0] p-3 hover:bg-slate-50 cursor-pointer"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{cam.name}</p>
                  <p className="text-xs text-slate-500">{cam.location}</p>
                </div>
                <StatusBadge status={cam.connectionStatus} />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
