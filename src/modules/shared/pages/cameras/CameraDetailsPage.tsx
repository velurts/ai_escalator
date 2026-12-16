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
import { useDevice } from '@/modules/shared/queries/deviceQueries';
import { getDeviceErrorMessage } from '@/modules/shared/services/deviceService';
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

  const {
    data: device,
    isLoading: deviceLoading,
    isError: deviceError,
    error: deviceErrorObj,
    refetch: refetchDevice,
  } = useDevice(id, isSuperAdmin || isOrgAdmin);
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

  if (isSuperAdmin || isOrgAdmin) {
    if (deviceLoading) return <LoadingSkeleton rows={6} />;
    if (deviceError || !device) {
      return (
        <ErrorState
          message={getDeviceErrorMessage(deviceErrorObj, 'Unable to load device details.')}
          onRetry={() => void refetchDevice()}
        />
      );
    }

    return (
      <div className="space-y-6">
        <PageHeader
          title={device.name || device.serialNo}
          description={
            device.currentAssignment
              ? `${device.currentAssignment.org.name} • ${device.currentAssignment.place.name} (${device.currentAssignment.place.type})`
              : `Serial: ${device.serialNo} • Unassigned`
          }
          breadcrumbs={[
            { label: 'Dashboard', to: dashboardRoute },
            { label: 'Devices', to: camerasRoute },
            { label: device.serialNo },
          ]}
          actions={
            <Button variant="outline" onClick={() => navigate(camerasRoute)}>
              <ArrowLeft className="h-4 w-4" />
              Back to Devices
            </Button>
          }
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4">
            <p className="text-xs text-slate-500">Serial Number</p>
            <p className="mt-1 font-mono text-sm font-semibold text-slate-900">{device.serialNo}</p>
          </div>
          <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4">
            <p className="text-xs text-slate-500">Status</p>
            <p className="mt-1 text-sm font-semibold text-slate-900">{device.status}</p>
          </div>
          <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4">
            <p className="text-xs text-slate-500">Microphone</p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {device.hasMic ? 'Enabled' : 'Disabled'}
            </p>
          </div>
          <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4">
            <p className="text-xs text-slate-500">Last Seen / Last Health</p>
            <p className="mt-1 text-xs font-medium text-slate-900">
              Seen: {device.lastSeenAt ? formatDateTime(device.lastSeenAt) : 'Never'}
            </p>
            <p className="text-xs text-slate-500">
              Health: {device.lastHealthAt ? formatDateTime(device.lastHealthAt) : 'Never'}
            </p>
          </div>
        </div>

        <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4 space-y-2">
          <h3 className="text-sm font-semibold text-slate-900">Current Assignment</h3>
          {device.currentAssignment ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
              <div>
                <p className="text-slate-500">Organization</p>
                <p className="font-medium text-slate-900">{device.currentAssignment.org.name}</p>
              </div>
              <div>
                <p className="text-slate-500">Location</p>
                <p className="font-medium text-slate-900">
                  {device.currentAssignment.place.name} ({device.currentAssignment.place.type})
                </p>
              </div>
              <div>
                <p className="text-slate-500">Assigned At</p>
                <p className="font-medium text-slate-900">
                  {formatDateTime(device.currentAssignment.assignedAt)}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500">This device is not currently assigned.</p>
          )}
        </div>

        {isSuperAdmin && (
          <>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4 space-y-1.5">
                <h3 className="text-sm font-semibold text-slate-900">Stream URL</h3>
                <p className="font-mono text-xs text-slate-700 break-all">
                  {device.streamUrl || 'No stream URL configured'}
                </p>
              </div>
              <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4 space-y-1.5">
                <h3 className="text-sm font-semibold text-slate-900">Latest Health Data</h3>
                {device.lastHealth ? (
                  <pre className="max-h-40 overflow-auto rounded bg-slate-50 p-2 text-[11px] text-slate-700">
                    {JSON.stringify(device.lastHealth, null, 2)}
                  </pre>
                ) : (
                  <p className="text-xs text-slate-500">
                    No health data recorded yet (null until a Device Status command succeeds).
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Assignment History ({device.assignments?.length ?? 0})
              </h3>
              {device.assignments && device.assignments.length > 0 ? (
                <div className="space-y-2">
                  {device.assignments.map((a) => (
                    <div
                      key={a.id}
                      className="flex flex-col gap-1 rounded-[8px] border border-[#E2E8F0] p-3 sm:flex-row sm:items-center sm:justify-between text-xs"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">
                          {a.place.name} ({a.place.type}) · {a.org.name}
                        </p>
                        <p className="text-slate-500">
                          Assigned: {formatDateTime(a.assignedAt)}
                          {a.returnedAt
                            ? ` • Returned: ${formatDateTime(a.returnedAt)}`
                            : ' • Active'}
                        </p>
                        {a.returnReason && (
                          <p className="text-slate-600">Reason: {a.returnReason}</p>
                        )}
                      </div>
                      <StatusBadge status={a.returnedAt ? 'Inactive' : 'Active'} />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">No assignment history recorded.</p>
              )}
            </div>
          </>
        )}
      </div>
    );
  }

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
