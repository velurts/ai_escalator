import { useState } from 'react';
import { Grid2X2, Grid3X3, LayoutGrid, Square } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { CameraGrid } from '@/components/camera/CameraGrid';
import { CameraPlayer } from '@/components/camera/CameraPlayer';
import { ErrorState } from '@/components/common/ErrorState';
import { FilterDropdown } from '@/components/common/FilterDropdown';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { PageHeader } from '@/components/common/PageHeader';
import { SearchInput } from '@/components/common/SearchInput';
import { ROUTES } from '@/config/routes';
import { useCameras } from '@/queries/cameraQueries';
import { useOrganizations } from '@/queries/organizationQueries';
import { useSites } from '@/queries/siteQueries';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setGridLayout, setShowAiOverlay, type GridLayoutMode } from '@/store/slices/cameraViewSlice';
import type { Camera } from '@/types';
import { getReadableErrorMessage } from '@/utils/errorHandler';

interface LiveMonitoringPageProps {
  isAdmin?: boolean;
  defaultLayout?: GridLayoutMode;
}

export function LiveMonitoringPage({
  isAdmin = true,
  defaultLayout,
}: LiveMonitoringPageProps) {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const gridLayout = useAppSelector((s) => s.cameraView.gridLayout);
  const showAiOverlay = useAppSelector((s) => s.cameraView.showAiOverlay);

  const [search, setSearch] = useState('');
  const [orgFilter, setOrgFilter] = useState(isAdmin ? 'ALL' : user?.organizationId ?? 'ALL');
  const [siteFilter, setSiteFilter] = useState('ALL');
  const [fullscreenCam, setFullscreenCam] = useState<Camera | null>(null);

  const activeLayout = defaultLayout ?? gridLayout;

  const { data: orgsData } = useOrganizations({ pageSize: 100 });
  const { data: sitesData } = useSites({ pageSize: 100 });
  const { data, isLoading, isError, error, refetch } = useCameras({
    pageSize: 50,
    search,
    organizationId: isAdmin ? orgFilter : user?.organizationId,
    siteId: siteFilter,
  });

  const orgs = orgsData?.items ?? [];
  const sites = (sitesData?.items ?? []).filter(
    (s) => isAdmin || !user?.assignedSiteIds.length || user.assignedSiteIds.includes(s.id)
  );
  const cameras = (data?.items ?? []).filter(
    (c) => isAdmin || !user?.assignedSiteIds.length || user.assignedSiteIds.includes(c.siteId)
  );

  const layoutButtons: Array<{ mode: GridLayoutMode; label: string; icon: typeof Square }> = [
    { mode: '1', label: '1x1', icon: Square },
    { mode: '4', label: '2x2', icon: Grid2X2 },
    { mode: '9', label: '3x3', icon: Grid3X3 },
    { mode: '16', label: '4x4', icon: LayoutGrid },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Live Camera Monitoring"
        description="Real-time CCTV camera feeds with AI detection overlays and grid controls."
        breadcrumbs={[
          { label: 'Dashboard', to: isAdmin ? ROUTES.ADMIN.DASHBOARD : ROUTES.USER.DASHBOARD },
          { label: 'Live Monitoring' },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-[8px] border border-[#E2E8F0] bg-white px-3 py-1.5">
              <Label className="text-xs">AI Overlay</Label>
              <Switch
                checked={showAiOverlay}
                onCheckedChange={(checked) => dispatch(setShowAiOverlay(checked))}
              />
            </div>
            <div className="flex items-center rounded-[8px] border border-[#E2E8F0] bg-white p-1">
              {layoutButtons.map((btn) => {
                const Icon = btn.icon;
                const active = activeLayout === btn.mode;
                return (
                  <Button
                    key={btn.mode}
                    size="sm"
                    variant={active ? 'default' : 'ghost'}
                    className="h-7 px-2.5 text-xs"
                    onClick={() => dispatch(setGridLayout(btn.mode))}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{btn.label}</span>
                  </Button>
                );
              })}
            </div>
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
          onViewDetails={(cam) =>
            navigate(isAdmin ? ROUTES.ADMIN.CAMERA_DETAILS(cam.id) : ROUTES.USER.CAMERA_DETAILS(cam.id))
          }
        />
      )}

      <Dialog open={Boolean(fullscreenCam)} onOpenChange={(open) => !open && setFullscreenCam(null)}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>{fullscreenCam?.name}</DialogTitle>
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
