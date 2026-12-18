import { useState } from 'react';
import { ChevronLeft, ChevronRight, Eye } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/modules/shared/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/modules/shared/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger } from '@/modules/shared/components/ui/tabs';
import { CameraDetailsPanel } from '@/modules/shared/components/camera/CameraDetailsPanel';
import { CameraGrid } from '@/modules/shared/components/camera/CameraGrid';
import { CameraPlayer } from '@/modules/shared/components/camera/CameraPlayer';
import { EquipmentBadge } from '@/modules/shared/components/common/EquipmentBadge';
import { ErrorState } from '@/modules/shared/components/common/ErrorState';
import { FilterDropdown } from '@/modules/shared/components/common/FilterDropdown';
import { LoadingSkeleton } from '@/modules/shared/components/common/LoadingSkeleton';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { SearchInput } from '@/modules/shared/components/common/SearchInput';
import { ROUTES } from '@/config/routes';
import { useAuth } from '@/modules/shared/hooks/useAuth';
import { useCameras } from '@/modules/shared/queries/cameraQueries';
import { useOrganizations } from '@/modules/super-admin/queries/organizationQueries';
import { useSites } from '@/modules/admin/queries/siteQueries';
import { useAppSelector } from '@/redux/hooks';
import type { GridLayoutMode } from '@/redux/slices/cameraViewSlice';
import type { Camera, EquipmentTypeFilter } from '@/modules/shared/types';
import { getReadableErrorMessage } from '@/modules/shared/utils/errorHandler';

interface LiveMonitoringPageProps {
  isAdmin?: boolean;
  defaultLayout?: GridLayoutMode;
  defaultEquipmentType?: EquipmentTypeFilter;
  embedded?: boolean;
}

export function LiveMonitoringPage({
  isAdmin = true,
  defaultLayout,
  defaultEquipmentType = 'ALL',
  embedded = false,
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
  const [fullscreenCam, setFullscreenCam] = useState<Camera | null>(null);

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

  return (
    <div className="space-y-5">
      {!embedded && (
        <PageHeader
          title={pageTitle}
          description="Real-time Lift & Escalator CCTV camera feeds with AI detection overlays."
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
      )}

      {embedded ? (
        <div className="flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-white p-3.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2 flex-1">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search cameras by name or location..."
              className="w-full sm:w-64"
            />
            {isSuperAdmin && (
              <FilterDropdown
                value={orgFilter}
                onChange={(v) => {
                  setOrgFilter(v);
                  setSiteFilter('ALL');
                  setCameraFilter('ALL');
                }}
                allLabel="All Organizations"
                options={orgs.map((o) => ({ label: o.name, value: o.id }))}
                className="w-44"
              />
            )}
            <FilterDropdown
              value={siteFilter}
              onChange={(v) => {
                setSiteFilter(v);
                setCameraFilter('ALL');
              }}
              allLabel="All Sites"
              options={sites
                .filter((s) => !isSuperAdmin || orgFilter === 'ALL' || s.organizationId === orgFilter)
                .map((s) => ({ label: s.name, value: s.id }))}
              className="w-44"
            />
            <FilterDropdown
              value={cameraFilter}
              onChange={setCameraFilter}
              allLabel="All Cameras"
              options={allScopedCameras.map((c) => ({ label: c.name, value: c.id }))}
              className="w-48"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {selectedSiteObj && <EquipmentBadge equipmentTypes={selectedSiteObj.equipmentTypes} />}
            <Tabs
              value={equipmentFilter}
              onValueChange={(v) => {
                setEquipmentFilter(v as EquipmentTypeFilter);
                setCameraFilter('ALL');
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
        </div>
      ) : (
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search cameras or sites..."
            className="w-full lg:max-w-sm"
          />
          <div className="flex flex-wrap items-center gap-2">
            {isSuperAdmin && (
              <FilterDropdown
                value={orgFilter}
                onChange={(v) => {
                  setOrgFilter(v);
                  setSiteFilter('ALL');
                  setCameraFilter('ALL');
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
              }}
              allLabel="All Sites"
              options={sites
                .filter((s) => !isSuperAdmin || orgFilter === 'ALL' || s.organizationId === orgFilter)
                .map((s) => ({ label: s.name, value: s.id }))}
              className="w-48"
            />
            <FilterDropdown
              value={cameraFilter}
              onChange={setCameraFilter}
              allLabel="All Cameras"
              options={allScopedCameras.map((c) => ({ label: c.name, value: c.id }))}
              className="w-56"
            />
          </div>
        </div>
      )}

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

      {/* Fullscreen Camera & Details Modal */}
      <Dialog open={Boolean(fullscreenCam)} onOpenChange={(open) => !open && setFullscreenCam(null)}>
        <DialogContent className="w-[95vw] max-w-6xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
              <div>
                <DialogTitle>{fullscreenCam?.name}</DialogTitle>
                {fullscreenCam && (
                  <p className="text-xs text-slate-500">
                    {fullscreenCam.organizationName} • {fullscreenCam.siteName}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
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
                {fullscreenCam && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const camId = fullscreenCam.id;
                      setFullscreenCam(null);
                      navigate(cameraDetailsRoute(camId));
                    }}
                  >
                    <Eye className="h-4 w-4" />
                    Full Details Page
                  </Button>
                )}
              </div>
            </div>
          </DialogHeader>
          {fullscreenCam && (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="lg:col-span-7">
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
              </div>
              <div className="lg:col-span-5">
                <CameraDetailsPanel camera={fullscreenCam} />
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
