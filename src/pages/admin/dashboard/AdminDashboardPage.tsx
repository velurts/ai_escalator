import {
  Activity,
  AlertTriangle,
  Building2,
  Camera,
  MapPin,
  ShieldAlert,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { DataTable, type ColumnDef } from '@/components/common/DataTable';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ROUTES } from '@/config/routes';
import { useAdminDashboard } from '@/queries/dashboardQueries';
import type { CameraStatus } from '@/types';
import { getReadableErrorMessage } from '@/utils/errorHandler';
import { formatRelativeTime } from '@/utils/formatters';

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const { data, isLoading, isError, error, refetch } = useAdminDashboard();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Admin Dashboard" description="Platform-wide AI camera monitoring overview" />
        <LoadingSkeleton rows={8} />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <ErrorState
        message={getReadableErrorMessage(error, 'Unable to load dashboard metrics.')}
        onRetry={() => void refetch()}
      />
    );
  }

  const { stats } = data;

  const statusColumns: ColumnDef<CameraStatus>[] = [
    {
      key: 'cameraName',
      header: 'Camera',
      render: (row) => <span className="font-medium text-slate-900">{row.cameraName}</span>,
    },
    {
      key: 'siteName',
      header: 'Site',
      render: (row) => <span className="font-medium text-slate-900">{row.siteName}</span>,
    },
    {
      key: 'connectionStatus',
      header: 'Connectivity',
      render: (row) => <StatusBadge status={row.connectionStatus} />,
    },
    {
      key: 'aiProcessingStatus',
      header: 'AI Processing',
      render: (row) => <StatusBadge status={row.aiProcessingStatus} />,
    },
    {
      key: 'uptimePercent',
      header: 'Uptime',
      render: (row) => <span className="text-xs font-medium">{row.uptimePercent}%</span>,
    },
    {
      key: 'lastHeartbeat',
      header: 'Last Heartbeat',
      render: (row) => <span className="text-xs text-slate-500">{formatRelativeTime(row.lastHeartbeat)}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Dashboard"
        description="Real-time overview of organizations, sites, CCTV cameras, AI detections, and alerts."
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Organizations"
          value={stats.totalOrganizations}
          icon={<Building2 className="h-5 w-5" />}
          accentColor="primary"
          onClick={() => navigate(ROUTES.ADMIN.ORGANIZATIONS)}
        />
        <StatCard
          title="Total Sites"
          value={stats.totalSites}
          icon={<MapPin className="h-5 w-5" />}
          accentColor="accent"
          onClick={() => navigate(ROUTES.ADMIN.SITES)}
        />
        <StatCard
          title="Total Cameras"
          value={stats.totalCameras}
          icon={<Camera className="h-5 w-5" />}
          accentColor="primary"
          onClick={() => navigate(ROUTES.ADMIN.CAMERAS)}
        />
        <StatCard
          title="Online Cameras"
          value={stats.onlineCameras}
          subtitle={`${Math.round((stats.onlineCameras / Math.max(1, stats.totalCameras)) * 100)}% connected`}
          icon={<Wifi className="h-5 w-5" />}
          accentColor="secondary"
          onClick={() => navigate(ROUTES.ADMIN.CAMERA_STATUS)}
        />
        <StatCard
          title="Offline Cameras"
          value={stats.offlineCameras}
          icon={<WifiOff className="h-5 w-5" />}
          accentColor="danger"
          onClick={() => navigate(ROUTES.ADMIN.CAMERA_STATUS)}
        />
        <StatCard
          title="Active AI Events"
          value={stats.activeAIEvents}
          subtitle="Cameras running AI inference"
          icon={<Activity className="h-5 w-5" />}
          accentColor="secondary"
        />
        <StatCard
          title="Total Detected Faults"
          value={stats.totalDetectedFaults}
          icon={<ShieldAlert className="h-5 w-5" />}
          accentColor="warning"
          onClick={() => navigate(ROUTES.ADMIN.FAULTS)}
        />
        <StatCard
          title="Critical Alerts"
          value={stats.criticalAlerts}
          subtitle={`${stats.activeAlerts} total active alerts`}
          icon={<AlertTriangle className="h-5 w-5" />}
          accentColor="danger"
          onClick={() => navigate(ROUTES.ADMIN.ALERTS)}
        />
      </div>

      {/* Charts Row 1 */}
      {/* <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <DetectionTrendChart data={data.dailyFaultTrend} />
        </div>
        <FaultSeverityChart
          data={data.connectivityOverview}
          title="Camera Connectivity Overview"
          description="Live connection status across all cameras"
        />
      </div> */}

      {/* Charts Row 2 */}
      {/* <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <SiteDistributionChart
          data={data.orgCameraDistribution}
          title="Organization-wise Cameras"
          description="Camera distribution per organization"
        />
        <SiteDistributionChart
          data={data.siteCameraDistribution}
          title="Site-wise Camera Distribution"
          description="Camera distribution per site"
        />
        <FaultSeverityChart
          data={data.alertSeverityDistribution}
          title="Alert Severity Distribution"
          description="Breakdown of alerts by severity"
        />
      </div> */}

      {/* Recent Events & Alerts */}
      {/* <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle>Recent Detection Events</CardTitle>
            <button
              type="button"
              onClick={() => navigate(ROUTES.ADMIN.FAULTS)}
              className="text-xs font-medium text-[#16A36A] hover:underline cursor-pointer"
            >
              View all
            </button>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.recentEvents.map((evt) => (
              <div
                key={evt.id}
                className="flex items-center justify-between gap-3 rounded-[8px] border border-[#E2E8F0] p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">{evt.eventName}</p>
                  <p className="truncate text-xs text-slate-500">
                    {evt.cameraName} • {evt.siteName}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <SeverityBadge severity={evt.severity} />
                  <span className="text-[11px] text-slate-400">
                    {formatRelativeTime(evt.detectionTime)}
                  </span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle>Recent Alerts</CardTitle>
            <button
              type="button"
              onClick={() => navigate(ROUTES.ADMIN.ALERTS)}
              className="text-xs font-medium text-[#16A36A] hover:underline cursor-pointer"
            >
              Manage alerts
            </button>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.recentAlerts.map((alert) => (
              <div
                key={alert.id}
                className="flex items-center justify-between gap-3 rounded-[8px] border border-[#E2E8F0] p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">{alert.title}</p>
                  <p className="truncate text-xs text-slate-500">
                    {alert.organizationName} • {alert.siteName}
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

      {/* Camera Status Table */}
      <div className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900">Camera Status Overview</h2>
        <DataTable
          data={data.cameraStatuses.slice(0, 8)}
          columns={statusColumns}
          keyExtractor={(r) => r.cameraId}
          onRowClick={(r) => navigate(ROUTES.ADMIN.CAMERA_DETAILS(r.cameraId))}
        />
      </div>
    </div>
  );
}
