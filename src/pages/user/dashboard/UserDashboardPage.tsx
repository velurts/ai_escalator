import { Activity, AlertTriangle, Camera, ShieldAlert, Wifi, WifiOff } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { CameraCard } from '@/components/camera/CameraCard';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { ROUTES } from '@/config/routes';
import { useUserDashboard } from '@/queries/dashboardQueries';
import { useAppSelector } from '@/store/hooks';
import { getReadableErrorMessage } from '@/utils/errorHandler';

export function UserDashboardPage() {
  const navigate = useNavigate();
  const user = useAppSelector((s) => s.auth.user);
  const { data, isLoading, isError, error, refetch } = useUserDashboard(
    user?.organizationId,
    user?.assignedSiteIds
  );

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

  return (
    <div className="space-y-6">
      <PageHeader
        title="Monitoring Dashboard"
        description={`Live camera health, AI detections, and alerts for ${user?.organizationName ?? 'your assigned sites'}.`}
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Cameras"
          value={stats.totalCameras}
          subtitle={`Across ${stats.assignedSites} assigned sites`}
          icon={<Camera className="h-5 w-5" />}
          accentColor="primary"
          onClick={() => navigate(ROUTES.USER.CAMERAS)}
        />
        <StatCard
          title="Online Cameras"
          value={stats.onlineCameras}
          icon={<Wifi className="h-5 w-5" />}
          accentColor="secondary"
          onClick={() => navigate(ROUTES.USER.CAMERA_STATUS)}
        />
        <StatCard
          title="Offline Cameras"
          value={stats.offlineCameras}
          icon={<WifiOff className="h-5 w-5" />}
          accentColor="danger"
          onClick={() => navigate(ROUTES.USER.CAMERA_STATUS)}
        />
        <StatCard
          title="Total AI Events"
          value={stats.activeAIEvents}
          subtitle="Active AI-monitored feeds"
          icon={<Activity className="h-5 w-5" />}
          accentColor="accent"
        />
        <StatCard
          title="Total Detected Faults"
          value={stats.totalDetectedFaults}
          icon={<ShieldAlert className="h-5 w-5" />}
          accentColor="warning"
          onClick={() => navigate(ROUTES.USER.FAULTS)}
        />
        <StatCard
          title="Active Alerts"
          value={stats.activeAlerts}
          icon={<AlertTriangle className="h-5 w-5" />}
          accentColor="warning"
          onClick={() => navigate(ROUTES.USER.ALERTS)}
        />
        <StatCard
          title="Critical Alerts"
          value={stats.criticalAlerts}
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
            onClick={() => navigate(ROUTES.USER.MONITORING_GRID)}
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
                    {alert.cameraName} • {formatRelativeTime(alert.createdAt)}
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
