import { Activity, AlertTriangle, Camera, ShieldAlert, Wifi } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Tabs, TabsList, TabsTrigger } from '@/modules/shared/components/ui/tabs';
import { CameraCard } from '@/modules/shared/components/camera/CameraCard';
import { ErrorState } from '@/modules/shared/components/common/ErrorState';
import { FilterDropdown } from '@/modules/shared/components/common/FilterDropdown';
import { LoadingSkeleton } from '@/modules/shared/components/common/LoadingSkeleton';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { StatCard } from '@/modules/shared/components/common/StatCard';
import { ROUTES } from '@/config/routes';
import { useEquipmentContext } from '@/modules/shared/hooks/useEquipmentContext';
import { useCameras } from '@/modules/shared/queries/cameraQueries';
import { useUserDashboard } from '@/modules/shared/queries/dashboardQueries';
import { useAppSelector } from '@/redux/hooks';
import type { EquipmentTypeFilter } from '@/modules/shared/types';
import { getReadableErrorMessage } from '@/modules/shared/utils/errorHandler';

export function UserDashboardPage() {
  const navigate = useNavigate();
  const user = useAppSelector((s) => s.auth.user);
  const {
    currentSiteId,
    availableSites,
    selectedEquipmentType,
    setSite,
    setEquipmentType,
  } = useEquipmentContext(false);

  const { data, isLoading, isError, error, refetch } = useUserDashboard(
    user?.organizationId,
    user?.assignedSiteIds
  );

  const { data: scopedCamerasData } = useCameras({
    organizationId: user?.organizationId,
    siteId: currentSiteId === 'ALL' ? undefined : currentSiteId,
    equipmentType: selectedEquipmentType,
    pageSize: 100,
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Customer Dashboard" description="Assigned sites and camera monitoring" />
        <LoadingSkeleton rows={6} />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <ErrorState
        message={getReadableErrorMessage(error, 'Unable to load your monitoring dashboard.')}
        onRetry={() => void refetch()}
      />
    );
  }

  const { stats } = data;
  const scopedCameras = (scopedCamerasData?.items ?? []).filter(
    (c) => !user?.assignedSiteIds.length || (c.siteId ? user.assignedSiteIds.includes(c.siteId) : false)
  );
  const liftCount = scopedCameras.filter((c) => c.equipmentType === 'LIFT').length;
  const escalatorCount = scopedCameras.filter((c) => c.equipmentType === 'ESCALATOR').length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Monitoring Dashboard"
        description={`Live Lift & Escalator camera health, AI detections, and alerts for ${user?.organizationName ?? 'your assigned sites'}.`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <FilterDropdown
              value={currentSiteId}
              onChange={setSite}
              allLabel="All Sites"
              options={availableSites.map((s) => ({ label: s.name, value: s.id }))}
              className="w-44"
            />
            <Tabs
              value={selectedEquipmentType}
              onValueChange={(v) => setEquipmentType(v as EquipmentTypeFilter)}
            >
              <TabsList>
                <TabsTrigger value="ALL">All</TabsTrigger>
                <TabsTrigger value="LIFT">Lift</TabsTrigger>
                <TabsTrigger value="ESCALATOR">Escalator</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Cameras"
          value={scopedCameras.length || stats.totalCameras}
          subtitle={`Across ${stats.assignedSites} assigned sites`}
          icon={<Camera className="h-5 w-5" />}
          accentColor="primary"
          onClick={() => navigate(ROUTES.USER.CAMERAS)}
        />
        <StatCard
          title="Total Lifts"
          value={liftCount}
          icon={<Camera className="h-5 w-5" />}
          accentColor="accent"
          onClick={() => navigate(ROUTES.USER.MONITORING_LIFT)}
        />
        <StatCard
          title="Total Escalators"
          value={escalatorCount}
          icon={<Activity className="h-5 w-5" />}
          accentColor="warning"
          onClick={() => navigate(ROUTES.USER.MONITORING_ESCALATOR)}
        />
        <StatCard
          title="Online Cameras"
          value={stats.onlineCameras}
          subtitle={`${stats.offlineCameras} offline`}
          icon={<Wifi className="h-5 w-5" />}
          accentColor="secondary"
          onClick={() => navigate(ROUTES.USER.CAMERAS)}
        />
        <StatCard
          title="Total AI Events"
          value={stats.activeAIEvents}
          subtitle="Active AI-monitored feeds"
          icon={<Activity className="h-5 w-5" />}
          accentColor="accent"
        />
        <StatCard
          title="Detected Faults"
          value={stats.totalDetectedFaults}
          icon={<ShieldAlert className="h-5 w-5" />}
          accentColor="warning"
          onClick={() => navigate(ROUTES.USER.FAULTS)}
        />
        <StatCard
          title="Active Alerts"
          value={stats.activeAlerts}
          subtitle={`${stats.criticalAlerts} critical`}
          icon={<AlertTriangle className="h-5 w-5" />}
          accentColor="danger"
          onClick={() => navigate(ROUTES.USER.ALERTS)}
        />
      </div>

      {/* Charts */}
      {/* <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <CameraAvailabilityChart data={data.availabilityTrend} />
        <DetectionTrendChart
          data={data.dailyDetectionTrend}
          title="Daily Detection Trends"
          description="Daily critical and warning events across your cameras"
        />
      </div> */}

      {/* Live Camera Preview */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Live Camera Preview</h2>
          <button
            type="button"
            onClick={() => navigate(ROUTES.USER.MONITORING)}
            className="text-xs font-medium text-[#16A36A] hover:underline cursor-pointer"
          >
            Open Multi-Camera Grid
          </button>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {data.previewCameras.map((cam) => (
            <CameraCard
              key={cam.id}
              camera={cam}
              compact
              onViewDetails={(c) => navigate(ROUTES.USER.CAMERA_DETAILS(c.id))}
            />
          ))}
        </div>
      </div>

      {/* Summaries & Recent Faults/Alerts */}
      {/* <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <SiteDistributionChart
          data={data.siteCameraSummary}
          title="Site-wise Camera Summary"
          description="Camera availability by assigned site"
        />

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle>Active Alerts</CardTitle>
            <button
              type="button"
              onClick={() => navigate(ROUTES.USER.ALERTS)}
              className="text-xs font-medium text-[#16A36A] hover:underline cursor-pointer"
            >
              View all
            </button>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.activeAlerts.map((alert) => (
              <div
                key={alert.id}
                className="flex items-center justify-between gap-3 rounded-[8px] border border-[#E2E8F0] p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">{alert.title}</p>
                  <p className="truncate text-xs text-slate-500">
                    {alert.cameraName} â€¢ {formatRelativeTime(alert.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <SeverityBadge severity={alert.severity} />
                  <StatusBadge status={alert.status} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div> */}
    </div>
  );
}
