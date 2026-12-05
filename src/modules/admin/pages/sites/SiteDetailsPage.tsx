import { ArrowLeft } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/modules/shared/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/modules/shared/components/ui/card';
import { CameraCard } from '@/modules/shared/components/camera/CameraCard';
import { EquipmentBadge } from '@/modules/shared/components/common/EquipmentBadge';
import { ErrorState } from '@/modules/shared/components/common/ErrorState';
import { LoadingSkeleton } from '@/modules/shared/components/common/LoadingSkeleton';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { StatusBadge } from '@/modules/shared/components/common/StatusBadge';
import { ROUTES } from '@/config/routes';
import { useCameras } from '@/modules/shared/queries/cameraQueries';
import { useSite } from '@/modules/admin/queries/siteQueries';
import { getReadableErrorMessage } from '@/modules/shared/utils/errorHandler';

export function SiteDetailsPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();

  const dashboardRoute = ROUTES.SUPER_ADMIN.DASHBOARD;
  const sitesRoute = ROUTES.SUPER_ADMIN.SITES;
  const cameraDetailsRoute = (camId: string) => ROUTES.SUPER_ADMIN.CAMERA_DETAILS(camId);

  const { data: site, isLoading, isError, error, refetch } = useSite(id);
  const { data: camerasData } = useCameras({ siteId: id, pageSize: 50 });

  if (isLoading) return <LoadingSkeleton rows={6} />;
  if (isError || !site) {
    return (
      <ErrorState
        message={getReadableErrorMessage(error, 'Unable to load site details.')}
        onRetry={() => void refetch()}
      />
    );
  }

  const cameras = camerasData?.items ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title={site.name}
        description={`${site.organizationName} • ${site.city}, ${site.state}`}
        breadcrumbs={[
          { label: 'Dashboard', to: dashboardRoute },
          { label: 'Sites', to: sitesRoute },
          { label: site.name },
        ]}
        actions={
          <Button variant="outline" onClick={() => navigate(sitesRoute)}>
            <ArrowLeft className="h-4 w-4" />
            Back to Sites
          </Button>
        }
      />

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Site Information</CardTitle>
          <div className="flex items-center gap-2">
            <EquipmentBadge equipmentTypes={site.equipmentTypes} />
            <StatusBadge status={site.status} />
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 text-sm">
          <div>
            <p className="text-xs text-slate-500">Address</p>
            <p className="font-medium text-slate-900">
              {site.address}, {site.city}, {site.state}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Contact Person</p>
            <p className="font-medium text-slate-900">{site.contactPerson}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Contact Number</p>
            <p className="font-medium text-slate-900">{site.contactNumber}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Assigned Cameras</p>
            <p className="font-medium text-slate-900">{cameras.length}</p>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900">Cameras at this Site ({cameras.length})</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {cameras.map((cam) => (
            <CameraCard
              key={cam.id}
              camera={cam}
              onViewDetails={(c) => navigate(cameraDetailsRoute(c.id))}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
