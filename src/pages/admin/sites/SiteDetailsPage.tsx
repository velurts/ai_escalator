import { ArrowLeft } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CameraCard } from '@/components/camera/CameraCard';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ROUTES } from '@/config/routes';
import { useCameras } from '@/queries/cameraQueries';
import { useSite } from '@/queries/siteQueries';
import { getReadableErrorMessage } from '@/utils/errorHandler';

export function SiteDetailsPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();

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
          { label: 'Dashboard', to: ROUTES.ADMIN.DASHBOARD },
          { label: 'Sites', to: ROUTES.ADMIN.SITES },
          { label: site.name },
        ]}
        actions={
          <Button variant="outline" onClick={() => navigate(ROUTES.ADMIN.SITES)}>
            <ArrowLeft className="h-4 w-4" />
            Back to Sites
          </Button>
        }
      />

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Site Information</CardTitle>
          <StatusBadge status={site.status} />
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
              onViewDetails={(c) => navigate(ROUTES.ADMIN.CAMERA_DETAILS(c.id))}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
