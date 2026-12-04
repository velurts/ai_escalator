import { ArrowLeft } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { CameraDetailsPanel } from '@/components/camera/CameraDetailsPanel';
import { CameraPlayer } from '@/components/camera/CameraPlayer';
import { DataTable, type ColumnDef } from '@/components/common/DataTable';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ROUTES } from '@/config/routes';
import {
  useCamera,
  useCameraConnectionHistory,
  useLiveStream,
} from '@/queries/cameraQueries';
import type { CameraConnectionHistoryEntry } from '@/types';
import { getReadableErrorMessage } from '@/utils/errorHandler';
import { formatDateTime } from '@/utils/formatters';

export function CameraDetailsPage({ isAdmin = true }: { isAdmin?: boolean }) {
  const { id = '' } = useParams();
  const navigate = useNavigate();

  const { data: camera, isLoading, isError, error, refetch } = useCamera(id);
  const { data: stream, refetch: refetchStream } = useLiveStream(id);
  const { data: history = [] } = useCameraConnectionHistory(id);

  if (isLoading) return <LoadingSkeleton rows={6} />;
  if (isError || !camera) {
    return (
      <ErrorState
        message={getReadableErrorMessage(error, 'Unable to load camera information.')}
        onRetry={() => void refetch()}
      />
    );
  }

  const historyColumns: ColumnDef<CameraConnectionHistoryEntry>[] = [
    {
      key: 'status',
      header: 'Status',
      render: (h) => <StatusBadge status={h.status} />,
    },
    {
      key: 'timestamp',
      header: 'Timestamp',
      render: (h) => <span className="text-xs text-slate-600">{formatDateTime(h.timestamp)}</span>,
    },
    {
      key: 'reason',
      header: 'Details',
      render: (h) => <span className="text-xs text-slate-700">{h.reason ?? '—'}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={camera.name}
        description={`${camera.organizationName} • ${camera.siteName}`}
        breadcrumbs={[
          { label: 'Dashboard', to: isAdmin ? ROUTES.ADMIN.DASHBOARD : ROUTES.USER.DASHBOARD },
          { label: 'Cameras', to: isAdmin ? ROUTES.ADMIN.CAMERAS : ROUTES.USER.CAMERAS },
          { label: camera.name },
        ]}
        actions={
          <Button
            variant="outline"
            onClick={() => navigate(isAdmin ? ROUTES.ADMIN.CAMERAS : ROUTES.USER.CAMERAS)}
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Cameras
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <CameraPlayer
          cameraName={camera.name}
          location={camera.location}
          streamUrl={stream?.streamUrl ?? camera.streamReference}
          playbackFormat={stream?.playbackFormat}
          connectionStatus={camera.connectionStatus}
          aiProcessingStatus={camera.aiProcessingStatus}
          aiOverlayEnabled={stream?.aiOverlayEnabled ?? true}
          detectedBoxes={stream?.detectedBoxes}
          onRetry={() => void refetchStream()}
        />
        <CameraDetailsPanel camera={camera} />
      </div>

      <div className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900">Connection History</h2>
        <DataTable
          data={history}
          columns={historyColumns}
          keyExtractor={(h) => h.id}
          emptyTitle="No connection history recorded"
        />
      </div>
    </div>
  );
}
