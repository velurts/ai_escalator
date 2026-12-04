import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/modules/shared/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/modules/shared/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger } from '@/modules/shared/components/ui/tabs';
import { CameraGrid } from '@/modules/shared/components/camera/CameraGrid';
import { CameraPlayer } from '@/modules/shared/components/camera/CameraPlayer';
import { EquipmentBadge } from '@/modules/shared/components/common/EquipmentBadge';
import { ErrorState } from '@/modules/shared/components/common/ErrorState';
import { FilterDropdown } from '@/modules/shared/components/common/FilterDropdown';
import { LoadingSkeleton } from '@/modules/shared/components/common/LoadingSkeleton';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { SearchInput } from '@/modules/shared/components/common/SearchInput';
import { ROUTES } from '@/config/routes';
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
}

export function LiveMonitoringPage({
  isAdmin = true,
  defaultLayout,
  defaultEquipmentType = 'ALL',
}: LiveMonitoringPageProps) {
  const user = useAppSelector((s) => s.auth.user);
  const gridLayout = useAppSelector((s) => s.cameraView.gridLayout);
  const showAiOverlay = useAppSelector((s) => s.cameraView.showAiOverlay);

  const [search, setSearch] = useState('');
  const [orgFilter, setOrgFilter] = useState(isAdmin ? 'ALL' : user?.organizationId ?? 'ALL');
  const [siteFilter, setSiteFilter] = useState('ALL');
  const [equipmentFilter, setEquipmentFilter] = useState<EquipmentTypeFilter>(defaultEquipmentType);
  const [fullscreenCam, setFullscreenCam] = useState<Camera | null>(null);

  const activeLayout = defaultLayout ?? gridLayout;

  const { data: orgsData } = useOrganizations({ pageSize: 100 });
  const { data: sitesData } = useSites({ pageSize: 100 });
  const { data, isLoading, isError, error, refetch } = useCameras({
    pageSize: 50,
    search,
    organizationId: isAdmin ? orgFilter : user?.organizationId,
    siteId: siteFilter,
    equipmentType: equipmentFilter,
  });

  const orgs = orgsData?.items ?? [];
  const sites = (sitesData?.items ?? []).filter(
    (s) => isAdmin || !user?.assignedSiteIds.length || user.assignedSiteIds.includes(s.id)
  );
  const selectedSiteObj = sites.find((s) => s.id === siteFilter) ?? null;
  const cameras = (data?.items ?? []).filter(
    (c) => isAdmin || !user?.assignedSiteIds.length || (c.siteId ? user.assignedSiteIds.includes(c.siteId) : false)
  );

  const pageTitle =
    equipmentFilter === 'LIFT'
      ? 'Lift Camera Monitoring'
      : equipmentFilter === 'ESCALATOR'
      ? 'Escalator Camera Monitoring'
      : 'Live Camera Monitoring';

  return (
    <div className="space-y-5">
      <PageHeader
        title={pageTitle}
        description="Real-time Lift & Escalator CCTV camera feeds with AI detection overlays."
        breadcrumbs={[
          { label: 'Dashboard', to: isAdmin ? ROUTES.ADMIN.DASHBOARD : ROUTES.USER.DASHBOARD },
          { label: pageTitle },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {selectedSiteObj && <EquipmentBadge equipmentTypes={selectedSiteObj.equipmentTypes} />}
            <Tabs
              value={equipmentFilter}
              onValueChange={(v) => setEquipmentFilter(v as EquipmentTypeFilter)}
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

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search cameras by name or location..."
          className="w-full lg:max-w-sm"
        />
        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <FilterDropdown
              value={orgFilter}
              onChange={(v) => {
                setOrgFilter(v);
                setSiteFilter('ALL');
              }}
              allLabel="All Organizations"
              options={orgs.map((o) => ({ label: o.name, value: o.id }))}
              className="w-48"
            />
          )}
          <FilterDropdown
            value={siteFilter}
            onChange={setSiteFilter}
            allLabel="All Sites"
            options={sites
              .filter((s) => orgFilter === 'ALL' || s.organizationId === orgFilter)
              .map((s) => ({ label: s.name, value: s.id }))}
            className="w-48"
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
          cameras={cameras}
          layout={activeLayout}
          aiOverlayEnabled={showAiOverlay}
          onFullscreen={(cam) => setFullscreenCam(cam)}
          // onViewDetails={(cam) =>
          //   navigate(isAdmin ? ROUTES.ADMIN.CAMERA_DETAILS(cam.id) : ROUTES.USER.CAMERA_DETAILS(cam.id))
          // }
        />
      )}

      <Dialog open={Boolean(fullscreenCam)} onOpenChange={(open) => !open && setFullscreenCam(null)}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
              <DialogTitle>{fullscreenCam?.name}</DialogTitle>
              {fullscreenCam && cameras.length > 1 && (() => {
                const idx = cameras.findIndex((c) => c.id === fullscreenCam.id);
                const prevCam = idx > 0 ? cameras[idx - 1] : null;
                const nextCam = idx >= 0 && idx < cameras.length - 1 ? cameras[idx + 1] : null;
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
                      {idx + 1} / {cameras.length}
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
    </div>
  );
}
