import { useState } from 'react';
import { ChevronLeft, ChevronRight, Eye, Video } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/modules/shared/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/modules/shared/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger } from '@/modules/shared/components/ui/tabs';
import { CameraGrid } from '@/modules/shared/components/camera/CameraGrid';
import { CameraPlayer } from '@/modules/shared/components/camera/CameraPlayer';
import { DataTable, type ColumnDef } from '@/modules/shared/components/common/DataTable';
import { DateRangeFilter } from '@/modules/shared/components/common/DateRangeFilter';
import { EquipmentBadge } from '@/modules/shared/components/common/EquipmentBadge';
import { ErrorState } from '@/modules/shared/components/common/ErrorState';
import { FilterDropdown } from '@/modules/shared/components/common/FilterDropdown';
import { LoadingSkeleton } from '@/modules/shared/components/common/LoadingSkeleton';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { SearchInput } from '@/modules/shared/components/common/SearchInput';
import { StatusBadge } from '@/modules/shared/components/common/StatusBadge';
import { FaultEvidenceViewer } from '@/modules/shared/components/faults/FaultEvidenceViewer';
import { ROUTES } from '@/config/routes';
import { useAuth } from '@/modules/shared/hooks/useAuth';
import { useCameras } from '@/modules/shared/queries/cameraQueries';
import { useFaults } from '@/modules/shared/queries/faultQueries';
import { useOrganizations } from '@/modules/super-admin/queries/organizationQueries';
import { useSites } from '@/modules/admin/queries/siteQueries';
import { useAppSelector } from '@/redux/hooks';
import type { GridLayoutMode } from '@/redux/slices/cameraViewSlice';
import type { Camera, EquipmentTypeFilter, Fault } from '@/modules/shared/types';
import { getReadableErrorMessage } from '@/modules/shared/utils/errorHandler';
import { formatDateTime, formatDuration } from '@/modules/shared/utils/formatters';

interface LiveMonitoringPageProps {
  isAdmin?: boolean;
  defaultLayout?: GridLayoutMode;
  defaultEquipmentType?: EquipmentTypeFilter;
}

export function LiveMonitoringPage({
  isAdmin = true,
  defaultLayout,
  defaultEquipmentType = 'ALL',
}: LiveMonitoringPageProps) {
  const navigate = useNavigate();
  const user = useAppSelector((s) => s.auth.user);
  const { isSuperAdmin, isAdmin: isOrgAdmin } = useAuth();
  const gridLayout = useAppSelector((s) => s.cameraView.gridLayout);
  const showAiOverlay = useAppSelector((s) => s.cameraView.showAiOverlay);

  const [search, setSearch] = useState('');
  const [orgFilter, setOrgFilter] = useState(
    isSuperAdmin || isAdmin ? 'ALL' : user?.organizationId ?? 'ALL'
  );
  const [siteFilter, setSiteFilter] = useState('ALL');
  const [cameraFilter, setCameraFilter] = useState('ALL');
  const [equipmentFilter, setEquipmentFilter] = useState<EquipmentTypeFilter>(defaultEquipmentType);
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });
  const [eventsPage, setEventsPage] = useState(1);
  const [fullscreenCam, setFullscreenCam] = useState<Camera | null>(null);
  const [selectedFault, setSelectedFault] = useState<Fault | null>(null);
  const [evidenceTab, setEvidenceTab] = useState<'video' | 'snapshot'>('video');

  const activeLayout = defaultLayout ?? gridLayout;
  const scopedOrgId = isSuperAdmin ? orgFilter : user?.organizationId;

  const { data: orgsData } = useOrganizations({ pageSize: 100 });
  const { data: sitesData } = useSites({
    organizationId: isSuperAdmin ? undefined : user?.organizationId,
    pageSize: 100,
  });
  const { data, isLoading, isError, error, refetch } = useCameras({
    pageSize: 50,
    search,
    organizationId: scopedOrgId,
    siteId: siteFilter,
    equipmentType: equipmentFilter,
  });

  const {
    data: faultsData,
    isLoading: faultsLoading,
    isError: faultsIsError,
    error: faultsError,
    refetch: refetchFaults,
  } = useFaults({
    page: eventsPage,
    pageSize: 10,
    search,
    organizationId: scopedOrgId,
    siteId: siteFilter,
    cameraId: cameraFilter,
    equipmentType: equipmentFilter,
    startDate: dateRange.startDate,
    endDate: dateRange.endDate,
  });

  const orgs = orgsData?.items ?? [];
  const sites = (sitesData?.items ?? []).filter(
    (s) =>
      isSuperAdmin ||
      isOrgAdmin ||
      !user?.assignedSiteIds.length ||
      user.assignedSiteIds.includes(s.id)
  );
  const selectedSiteObj = sites.find((s) => s.id === siteFilter) ?? null;

  const allScopedCameras = (data?.items ?? []).filter(
    (c) =>
      isSuperAdmin ||
      isOrgAdmin ||
      !user?.assignedSiteIds.length ||
      (c.siteId ? user.assignedSiteIds.includes(c.siteId) : false)
  );

  const visibleCameras =
    cameraFilter === 'ALL'
      ? allScopedCameras
      : allScopedCameras.filter((c) => c.id === cameraFilter);

  const visibleEvents = (faultsData?.items ?? []).filter(
    (f) =>
      isSuperAdmin ||
      isOrgAdmin ||
      !user?.assignedSiteIds.length ||
      user.assignedSiteIds.includes(f.siteId)
  );

  const dashboardRoute = isSuperAdmin
    ? ROUTES.SUPER_ADMIN.DASHBOARD
    : isOrgAdmin
    ? ROUTES.ADMIN.DASHBOARD
    : ROUTES.USER.DASHBOARD;

  const cameraDetailsRoute = (camId: string) =>
    isSuperAdmin
      ? ROUTES.SUPER_ADMIN.CAMERA_DETAILS(camId)
      : isOrgAdmin
      ? ROUTES.ADMIN.CAMERA_DETAILS(camId)
      : ROUTES.USER.CAMERA_DETAILS(camId);

  const pageTitle =
    equipmentFilter === 'LIFT'
      ? 'Lift Camera Monitoring'
      : equipmentFilter === 'ESCALATOR'
      ? 'Escalator Camera Monitoring'
      : 'Live Camera Monitoring';

  const eventColumns: ColumnDef<Fault>[] = [
    {
      key: 'eventId',
      header: 'Event ID',
      render: (f) => <span className="font-mono text-xs font-semibold text-slate-700">{f.eventId}</span>,
    },
    {
      key: 'eventName',
      header: 'Event',
      render: (f) => (
        <div>
          <p className="font-semibold text-slate-900">{f.eventName}</p>
          <p className="text-xs text-slate-500">{f.eventCategory}</p>
        </div>
      ),
    },
    {
      key: 'cameraName',
      header: 'Camera & Site',
      render: (f) => (
        <div>
          <p className="text-xs font-medium text-slate-800">{f.cameraName}</p>
          <p className="text-xs text-slate-500">{f.siteName}</p>
        </div>
      ),
    },
    {
      key: 'equipmentType',
      header: 'Equipment',
      render: (f) => <EquipmentBadge equipmentType={f.equipmentType} />,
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

  return (
    <div className="space-y-6">
      <PageHeader
        title={pageTitle}
        description="Real-time Lift & Escalator CCTV camera feeds and all camera events across sites."
        breadcrumbs={[
          { label: 'Dashboard', to: dashboardRoute },
          { label: pageTitle },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {selectedSiteObj && <EquipmentBadge equipmentTypes={selectedSiteObj.equipmentTypes} />}
            <Tabs
              value={equipmentFilter}
              onValueChange={(v) => {
                setEquipmentFilter(v as EquipmentTypeFilter);
                setCameraFilter('ALL');
                setEventsPage(1);
              }}
            >
              <TabsList>
                <TabsTrigger value="ALL">All</TabsTrigger>
                {(!selectedSiteObj || selectedSiteObj.equipmentTypes.includes('LIFT')) && (
                  <TabsTrigger value="LIFT">Lift</TabsTrigger>
                )}
                {(!selectedSiteObj || selectedSiteObj.equipmentTypes.includes('ESCALATOR')) && (
                  <TabsTrigger value="ESCALATOR">Escalator</TabsTrigger>
                )}
              </TabsList>
            </Tabs>
          </div>
        }
      />

      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              setEventsPage(1);
            }}
            placeholder="Search cameras, sites, or events..."
            className="w-full lg:max-w-sm"
          />
          <DateRangeFilter
            startDate={dateRange.startDate}
            endDate={dateRange.endDate}
            onChange={(r) => {
              setDateRange(r);
              setEventsPage(1);
            }}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isSuperAdmin && (
            <FilterDropdown
              value={orgFilter}
              onChange={(v) => {
                setOrgFilter(v);
                setSiteFilter('ALL');
                setCameraFilter('ALL');
                setEventsPage(1);
              }}
              allLabel="All Organizations"
              options={orgs.map((o) => ({ label: o.name, value: o.id }))}
              className="w-48"
            />
          )}
          <FilterDropdown
            value={siteFilter}
            onChange={(v) => {
              setSiteFilter(v);
              setCameraFilter('ALL');
              setEventsPage(1);
            }}
            allLabel="All Sites"
            options={sites
              .filter((s) => !isSuperAdmin || orgFilter === 'ALL' || s.organizationId === orgFilter)
              .map((s) => ({ label: s.name, value: s.id }))}
            className="w-48"
          />
          <FilterDropdown
            value={cameraFilter}
            onChange={(v) => {
              setCameraFilter(v);
              setEventsPage(1);
            }}
            allLabel="All Cameras"
            options={allScopedCameras.map((c) => ({ label: c.name, value: c.id }))}
            className="w-56"
          />
        </div>
      </div>

      {isLoading ? (
        <LoadingSkeleton rows={6} />
      ) : isError ? (
        <ErrorState
          message={getReadableErrorMessage(error, 'Unable to load camera feeds.')}
          onRetry={() => void refetch()}
        />
      ) : (
        <CameraGrid
          cameras={visibleCameras}
          layout={activeLayout}
          aiOverlayEnabled={showAiOverlay}
          onFullscreen={(cam) => setFullscreenCam(cam)}
          onViewDetails={(cam) => navigate(cameraDetailsRoute(cam.id))}
        />
      )}

      {/* All Events for Selected Site / Camera / Date Range */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Camera Events &amp; Faults</h2>
            <p className="text-xs text-slate-500">
              Showing all events across {cameraFilter === 'ALL' ? 'all cameras' : 'the selected camera'}
              {dateRange.startDate || dateRange.endDate ? ' for the selected date range' : ''}.
            </p>
          </div>
          {cameraFilter !== 'ALL' && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setCameraFilter('ALL');
                setEventsPage(1);
              }}
            >
              Show All Cameras
            </Button>
          )}
        </div>

        <DataTable
          data={visibleEvents}
          columns={eventColumns}
          keyExtractor={(f) => f.id}
          isLoading={faultsLoading}
          isError={faultsIsError}
          errorMessage={getReadableErrorMessage(faultsError, 'Unable to load camera events.')}
          onRetry={() => void refetchFaults()}
          page={faultsData?.page ?? eventsPage}
          pageSize={faultsData?.pageSize ?? 10}
          total={faultsData?.total ?? 0}
          totalPages={faultsData?.totalPages ?? 1}
          onPageChange={setEventsPage}
          onRowClick={(f) => {
            setEvidenceTab('video');
            setSelectedFault(f);
          }}
        />
      </div>

      {/* Fullscreen Camera Modal */}
      <Dialog open={Boolean(fullscreenCam)} onOpenChange={(open) => !open && setFullscreenCam(null)}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
              <DialogTitle>{fullscreenCam?.name}</DialogTitle>
              {fullscreenCam && visibleCameras.length > 1 && (() => {
                const idx = visibleCameras.findIndex((c) => c.id === fullscreenCam.id);
                const prevCam = idx > 0 ? visibleCameras[idx - 1] : null;
                const nextCam =
                  idx >= 0 && idx < visibleCameras.length - 1 ? visibleCameras[idx + 1] : null;
                return (
                  <div className="flex items-center gap-1 rounded-[8px] border border-[#E2E8F0] bg-slate-50 p-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs"
                      disabled={!prevCam}
                      onClick={() => prevCam && setFullscreenCam(prevCam)}
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Prev
                    </Button>
                    <span className="px-2 text-xs font-medium text-slate-600">
                      {idx + 1} / {visibleCameras.length}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs"
                      disabled={!nextCam}
                      onClick={() => nextCam && setFullscreenCam(nextCam)}
                    >
                      Next
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                );
              })()}
            </div>
          </DialogHeader>
          {fullscreenCam && (
            <CameraPlayer
              cameraName={fullscreenCam.name}
              location={fullscreenCam.location}
              streamUrl={fullscreenCam.streamReference}
              playbackFormat={
                fullscreenCam.streamFormat === 'rtsp-proxy' ? 'unsupported' : fullscreenCam.streamFormat
              }
              connectionStatus={fullscreenCam.connectionStatus}
              aiProcessingStatus={fullscreenCam.aiProcessingStatus}
              aiOverlayEnabled={showAiOverlay}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Event Evidence Modal */}
      <Dialog open={Boolean(selectedFault)} onOpenChange={(open) => !open && setSelectedFault(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{selectedFault?.eventName}</DialogTitle>
          </DialogHeader>
          {selectedFault && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-semibold text-slate-600">
                  {selectedFault.eventId}
                </span>
                <EquipmentBadge equipmentType={selectedFault.equipmentType} />
                <StatusBadge status={selectedFault.status} />
                <span className="text-xs text-slate-500">
                  {selectedFault.cameraName} • {selectedFault.siteName}
                </span>
              </div>
              <FaultEvidenceViewer
                key={`${selectedFault.id}-${evidenceTab}`}
                fault={selectedFault}
                defaultTab={evidenceTab}
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
