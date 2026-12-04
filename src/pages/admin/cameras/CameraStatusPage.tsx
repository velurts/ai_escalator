import { RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { DataTable, type ColumnDef } from '@/components/common/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ROUTES } from '@/config/routes';
import { useCameraStatus } from '@/queries/cameraQueries';
import type { CameraStatus } from '@/types';
import { getReadableErrorMessage } from '@/utils/errorHandler';
import { formatRelativeTime } from '@/utils/formatters';

export function CameraStatusPage({
  isAdmin = true,
  embedded = false,
}: {
  isAdmin?: boolean;
  embedded?: boolean;
}) {
  const navigate = useNavigate();
  const { data, isLoading, isError, error, refetch, isFetching } = useCameraStatus();

  const columns: ColumnDef<CameraStatus>[] = [
    {
      key: 'cameraName',
      header: 'Camera',
      render: (r) => <span className="font-semibold text-slate-900">{r.cameraName}</span>,
    },
    {
      key: 'connectionStatus',
      header: 'Connection Status',
      render: (r) => <StatusBadge status={r.connectionStatus} />,
    },
    {
      key: 'aiProcessingStatus',
      header: 'AI Processing',
      render: (r) => <StatusBadge status={r.aiProcessingStatus} />,
    },
    {
      key: 'uptimePercent',
      header: 'Uptime',
      render: (r) => <span className="font-medium text-slate-800">{r.uptimePercent}%</span>,
    },
    {
      key: 'fps',
      header: 'FPS',
      render: (r) => <span className="text-xs text-slate-600">{r.fps ?? 0} fps</span>,
    },
    {
      key: 'latencyMs',
      header: 'Stream Latency',
      render: (r) => (
        <span className="text-xs text-slate-600">{r.latencyMs ? `${r.latencyMs} ms` : '—'}</span>
      ),
    },
    {
      key: 'lastHeartbeat',
      header: 'Last Heartbeat',
      render: (r) => <span className="text-xs text-slate-500">{formatRelativeTime(r.lastHeartbeat)}</span>,
    },
  ];

  return (
    <div className="space-y-5">
      {!embedded ? (
        <PageHeader
          title="Camera Status"
          description="Real-time connectivity and AI pipeline health across monitored cameras."
          breadcrumbs={[
            { label: 'Dashboard', to: isAdmin ? ROUTES.ADMIN.DASHBOARD : ROUTES.USER.DASHBOARD },
            { label: 'Camera Status' },
          ]}
          actions={
            <Button variant="outline" size="sm" onClick={() => void refetch()} disabled={isFetching}>
              <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          }
        />
      ) : (
        <div className="flex justify-end">
          <Button variant="outline" size="sm" onClick={() => void refetch()} disabled={isFetching}>
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh Status
          </Button>
        </div>
      )}

      <DataTable
        data={data ?? []}
        columns={columns}
        keyExtractor={(r) => r.cameraId}
        isLoading={isLoading}
        isError={isError}
        errorMessage={getReadableErrorMessage(error, 'Unable to load camera status.')}
        onRetry={() => void refetch()}
        onRowClick={(r) =>
          navigate(
            isAdmin ? ROUTES.ADMIN.CAMERA_DETAILS(r.cameraId) : ROUTES.USER.CAMERA_DETAILS(r.cameraId)
          )
        }
      />
    </div>
  );
}
