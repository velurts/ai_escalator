import { useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Eye, Maximize2, Video } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/modules/shared/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/modules/shared/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/modules/shared/components/ui/tabs';
import { CameraDetailsPanel } from '@/modules/shared/components/camera/CameraDetailsPanel';
import { CameraPlayer } from '@/modules/shared/components/camera/CameraPlayer';
import { DataTable, type ColumnDef } from '@/modules/shared/components/common/DataTable';
import { ErrorState } from '@/modules/shared/components/common/ErrorState';
import { LoadingSkeleton } from '@/modules/shared/components/common/LoadingSkeleton';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { StatusBadge } from '@/modules/shared/components/common/StatusBadge';
import { FaultEvidenceViewer } from '@/modules/shared/components/faults/FaultEvidenceViewer';
import { ROUTES } from '@/config/routes';
import {
  useCamera,
  useCameraConnectionHistory,
  useCameras,
  useLiveStream,
} from '@/modules/shared/queries/cameraQueries';
import { useDetectionHistory, useFaults } from '@/modules/shared/queries/faultQueries';
import { useAuth } from '@/modules/shared/hooks/useAuth';
import { useAppSelector } from '@/redux/hooks';
import type { CameraConnectionHistoryEntry, DetectionEvent, Fault } from '@/modules/shared/types';
import { getReadableErrorMessage } from '@/modules/shared/utils/errorHandler';
import { formatDateTime, formatDuration } from '@/modules/shared/utils/formatters';

export function CameraDetailsPage({ isAdmin = true }: { isAdmin?: boolean }) {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const user = useAppSelector((s) => s.auth.user);
  const { isSuperAdmin, isAdmin: isOrgAdmin } = useAuth();

  const dashboardRoute = isSuperAdmin
    ? ROUTES.SUPER_ADMIN.DASHBOARD
    : isOrgAdmin
    ? ROUTES.ADMIN.DASHBOARD
    : ROUTES.USER.DASHBOARD;
  const camerasRoute = isSuperAdmin
    ? ROUTES.SUPER_ADMIN.CAMERAS
    : isOrgAdmin
    ? ROUTES.ADMIN.CAMERAS
    : ROUTES.USER.CAMERAS;
  const cameraDetailsRoute = (cameraId: string) =>
    isSuperAdmin
      ? ROUTES.SUPER_ADMIN.CAMERA_DETAILS(cameraId)
      : isOrgAdmin
      ? ROUTES.ADMIN.CAMERA_DETAILS(cameraId)
      : ROUTES.USER.CAMERA_DETAILS(cameraId);

  const [selectedFault, setSelectedFault] = useState<Fault | null>(null);
  const [evidenceTab, setEvidenceTab] = useState<'video' | 'snapshot'>('video');
  const [bigScreenOpen, setBigScreenOpen] = useState(false);

  const { data: camera, isLoading, isError, error, refetch } = useCamera(id);
  const { data: stream, refetch: refetchStream } = useLiveStream(id);
  const { data: history = [] } = useCameraConnectionHistory(id);
  const { data: faultsData, isLoading: faultsLoading } = useFaults({
    cameraId: id,
    pageSize: 50,
  });
  const { data: eventsData, isLoading: eventsLoading } = useDetectionHistory({
    cameraId: id,
    pageSize: 50,
  });
  const { data: camerasData } = useCameras({
    pageSize: 100,
    organizationId: isSuperAdmin ? undefined : user?.organizationId,
  });

  const allCameras = (camerasData?.items ?? []).filter(
    (c) => isAdmin || !user?.assignedSiteIds.length || (c.siteId ? user.assignedSiteIds.includes(c.siteId) : false)
  );
  const currentIndex = allCameras.findIndex((c) => c.id === id);
  const prevCamera = currentIndex > 0 ? allCameras[currentIndex - 1] : null;
  const nextCamera =
    currentIndex >= 0 && currentIndex < allCameras.length - 1 ? allCameras[currentIndex + 1] : null;

  const goToCamera = (cameraId: string) => {
    navigate(cameraDetailsRoute(cameraId));
  };

  if (isLoading) return <LoadingSkeleton rows={6} />;
  if (isError || !camera) {
    return (
      <ErrorState
        message={getReadableErrorMessage(error, 'Unable to load camera information.')}
        onRetry={() => void refetch()}
      />
    );
  }

  const cameraFaults = faultsData?.items ?? [];
  const cameraEvents = eventsData?.items ?? [];

  const faultColumns: ColumnDef<Fault>[] = [
    {
      key: 'eventId',
      header: 'Event ID',
      render: (f) => <span className="font-mono text-xs font-semibold text-slate-700">{f.eventId}</span>,
    },
    {
      key: 'eventName',
      header: 'Fault',
      render: (f) => (
        <div>
          <p className="font-semibold text-slate-900">{f.eventName}</p>
          <p className="text-xs text-slate-500">{f.eventCategory}</p>
        </div>
      ),
    },
    {
      key: 'detectionTimestamp',
      header: 'Detected At',
      render: (f) => <span className="text-xs text-slate-500">{formatDateTime(f.detectionTimestamp)}</span>,
    },
    {
      key: 'durationSeconds',
      header: 'Duration',
      render: (f) => <span className="text-xs text-slate-600">{formatDuration(f.durationSeconds)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (f) => <StatusBadge status={f.status} />,
    },
    {
      key: 'actions',
      header: 'Evidence',
      render: (f) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <Button
            variant="outline"
            size="sm"
            className="h-7 px-2 text-xs"
            onClick={() => {
              setEvidenceTab('video');
              setSelectedFault(f);
            }}
          >
            <Video className="h-3.5 w-3.5 text-[#123B32]" />
            Video
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs"
            onClick={() => {
              setEvidenceTab('snapshot');
              setSelectedFault(f);
            }}
          >
            <Eye className="h-3.5 w-3.5" />
            Inspect
          </Button>
        </div>
      ),
    },
  ];

  const eventColumns: ColumnDef<DetectionEvent>[] = [
    {
      key: 'eventId',
      header: 'Event ID',
      render: (e) => <span className="font-mono text-xs font-semibold text-slate-700">{e.eventId}</span>,
    },
    {
      key: 'eventName',
      header: 'Event Name',
      render: (e) => (
        <div>
          <p className="font-medium text-slate-900">{e.eventName}</p>
          <p className="text-xs text-slate-500">{e.eventCategory}</p>
        </div>
      ),
    },
    {
      key: 'detectionTime',
      header: 'Detection Time',
      render: (e) => <span className="text-xs text-slate-500">{formatDateTime(e.detectionTime)}</span>,
    },
    {
      key: 'durationSeconds',
      header: 'Duration',
      render: (e) => <span className="text-xs text-slate-600">{formatDuration(e.durationSeconds)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (e) => <StatusBadge status={e.status} />,
    },
  ];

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
      render: (h) => <span className="text-xs text-slate-700">{h.reason ?? 'â€”'}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={camera.name}
        description={
          camera.organizationId
            ? `${camera.organizationName} • ${camera.siteName}`
            : 'Unassigned (General Camera)'
        }
        breadcrumbs={[
          { label: 'Dashboard', to: dashboardRoute },
          { label: 'Cameras', to: camerasRoute },
          { label: camera.name },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {allCameras.length > 1 && currentIndex >= 0 && (
              <div className="flex items-center gap-1 rounded-[8px] border border-[#E2E8F0] bg-white p-1">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs"
                  disabled={!prevCamera}
                  onClick={() => prevCamera && goToCamera(prevCamera.id)}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Prev
                </Button>
                <span className="px-2 text-xs font-medium text-slate-600">
                  {currentIndex + 1} / {allCameras.length}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs"
                  disabled={!nextCamera}
                  onClick={() => nextCamera && goToCamera(nextCamera.id)}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            )}
            <Button
              variant="outline"
              onClick={() => setBigScreenOpen(true)}
            >
              <Maximize2 className="h-4 w-4" />
              Big Screen
            </Button>
            <Button
              variant="outline"
              onClick={() => navigate(camerasRoute)}
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Cameras
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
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
            onFullscreen={() => setBigScreenOpen(true)}
          />
        </div>
        <div className="lg:col-span-5">
          <CameraDetailsPanel camera={camera} />
        </div>
      </div>

      {/* Camera Faults, Detection Events & Connection History */}
      <Tabs defaultValue="faults" className="space-y-4">
        <TabsList>
          <TabsTrigger value="faults">Detected Faults ({cameraFaults.length})</TabsTrigger>
          <TabsTrigger value="events">Detection Events ({cameraEvents.length})</TabsTrigger>
          <TabsTrigger value="history">Connection History ({history.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="faults" className="mt-0">
          <DataTable
            data={cameraFaults}
            columns={faultColumns}
            keyExtractor={(f) => f.id}
            isLoading={faultsLoading}
            emptyTitle="No faults detected for this camera"
            emptyDescription="All AI-detected faults for this camera will appear here."
            onRowClick={(f) => {
              setEvidenceTab('video');
              setSelectedFault(f);
            }}
          />
        </TabsContent>

        <TabsContent value="events" className="mt-0">
          <DataTable
            data={cameraEvents}
            columns={eventColumns}
            keyExtractor={(e) => e.id}
            isLoading={eventsLoading}
            emptyTitle="No detection events for this camera"
            emptyDescription="Historical AI detection events for this camera will appear here."
          />
        </TabsContent>

        <TabsContent value="history" className="mt-0">
          <DataTable
            data={history}
            columns={historyColumns}
            keyExtractor={(h) => h.id}
            emptyTitle="No connection history recorded"
          />
        </TabsContent>
      </Tabs>

      <Dialog open={Boolean(selectedFault)} onOpenChange={(open) => !open && setSelectedFault(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{selectedFault?.eventName}</DialogTitle>
          </DialogHeader>
          {selectedFault && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={selectedFault.status} />
                <span className="font-mono text-xs text-slate-500">{selectedFault.eventId}</span>
              </div>
              <p className="text-sm text-slate-700">{selectedFault.description}</p>
              <FaultEvidenceViewer
                key={`${selectedFault.id}-${evidenceTab}`}
                fault={selectedFault}
                defaultTab={evidenceTab}
              />
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Big Screen Preview Modal */}
      <Dialog open={bigScreenOpen} onOpenChange={setBigScreenOpen}>
        <DialogContent className="w-[95vw] max-w-6xl">
          <DialogHeader>
            <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
              <div>
                <DialogTitle>{camera.name}</DialogTitle>
                <p className="text-xs text-slate-500">
                  {camera.organizationId
                    ? `${camera.organizationName} • ${camera.siteName}`
                    : 'Unassigned (General Camera)'}
                </p>
              </div>
              {allCameras.length > 1 && currentIndex >= 0 && (
                <div className="flex items-center gap-1 rounded-[8px] border border-[#E2E8F0] bg-slate-50 p-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    disabled={!prevCamera}
                    onClick={() => prevCamera && goToCamera(prevCamera.id)}
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Prev
                  </Button>
                  <span className="px-2 text-xs font-medium text-slate-600">
                    {currentIndex + 1} / {allCameras.length}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    disabled={!nextCamera}
                    onClick={() => nextCamera && goToCamera(nextCamera.id)}
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
          </DialogHeader>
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
        </DialogContent>
      </Dialog>
    </div>
  );
}
