import { ArrowLeft, Camera, MapPin, Users } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ROUTES } from '@/config/routes';
import { useCameras } from '@/queries/cameraQueries';
import { useOrganization } from '@/queries/organizationQueries';
import { useSites } from '@/queries/siteQueries';
import { useUsers } from '@/queries/userQueries';
import { getReadableErrorMessage } from '@/utils/errorHandler';
import { formatDate } from '@/utils/formatters';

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
        description={`Organization ID: ${org.id} • Created ${formatDate(org.createdAt)}`}
        breadcrumbs={[
          { label: 'Dashboard', to: ROUTES.ADMIN.DASHBOARD },
          { label: 'Organizations', to: ROUTES.ADMIN.ORGANIZATIONS },
          { label: org.name },
        ]}
        actions={
          <Button variant="outline" onClick={() => navigate(ROUTES.ADMIN.ORGANIZATIONS)}>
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
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 text-sm">
          <div>
            <p className="text-xs text-slate-500">Contact Person</p>
            <p className="font-medium text-slate-900">{org.contactPerson}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Email</p>
            <p className="font-medium text-slate-900">{org.email}</p>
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
                onClick={() => navigate(ROUTES.ADMIN.SITE_DETAILS(site.id))}
                className="flex items-center justify-between rounded-[8px] border border-[#E2E8F0] p-3 hover:bg-slate-50 cursor-pointer"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{site.name}</p>
                  <p className="text-xs text-slate-500">
                    {site.city}, {site.state} • {site.cameraCount} cameras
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
                onClick={() => navigate(ROUTES.ADMIN.CAMERA_DETAILS(cam.id))}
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
