import { useState } from 'react';
import { Activity, Clock, ShieldAlert, Wifi } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CameraAvailabilityChart } from '@/components/charts/CameraAvailabilityChart';
import { DetectionTrendChart } from '@/components/charts/DetectionTrendChart';
import { FaultSeverityChart } from '@/components/charts/FaultSeverityChart';
import { DataTable, type ColumnDef } from '@/components/common/DataTable';
import { ErrorState } from '@/components/common/ErrorState';
import { FilterDropdown } from '@/components/common/FilterDropdown';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { PageHeader } from '@/components/common/PageHeader';
import { StatCard } from '@/components/common/StatCard';
import { ROUTES } from '@/config/routes';
import { useCameraAnalytics } from '@/queries/dashboardQueries';
import { useOrganizations } from '@/queries/organizationQueries';
import { useSites } from '@/queries/siteQueries';
import { useAppSelector } from '@/store/hooks';
import type { CameraAnalytics } from '@/types';
import { getReadableErrorMessage } from '@/utils/errorHandler';

export function AnalyticsPage({
  isAdmin = true,
  title = 'Camera Analytics',
}: {
  isAdmin?: boolean;
  title?: string;
}) {
  const user = useAppSelector((s) => s.auth.user);
  const [orgFilter, setOrgFilter] = useState(isAdmin ? 'ALL' : user?.organizationId ?? 'ALL');
  const [siteFilter, setSiteFilter] = useState('ALL');
  const [granularity, setGranularity] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  const { data: orgsData } = useOrganizations({ pageSize: 100 });
  const { data: sitesData } = useSites({ pageSize: 100 });
  const { data, isLoading, isError, error, refetch } = useCameraAnalytics({
    organizationId: isAdmin ? orgFilter : user?.organizationId,
    siteId: siteFilter,
  });

  if (isLoading) return <LoadingSkeleton rows={6} />;
  if (isError || !data) {
    return (
      <ErrorState
        message={getReadableErrorMessage(error, 'Unable to load camera analytics.')}
        onRetry={() => void refetch()}
      />
    );
  }

  const trendData =
    granularity === 'daily'
      ? data.dailyStats
      : granularity === 'weekly'
      ? data.weeklyStats
      : data.monthlyStats;

  const camColumns: ColumnDef<CameraAnalytics['cameraEventCounts'][number]>[] = [
    {
      key: 'cameraName',
      header: 'Camera',
      render: (r) => <span className="font-semibold text-slate-900">{r.cameraName}</span>,
    },
    {
      key: 'siteName',
      header: 'Site',
      render: (r) => <span className="text-xs text-slate-600">{r.siteName}</span>,
    },
    {
      key: 'totalEvents',
      header: 'Total Events',
      render: (r) => <span className="font-semibold">{r.totalEvents}</span>,
    },
    {
      key: 'criticalCount',
      header: 'Critical',
      render: (r) => <span className="font-medium text-red-600">{r.criticalCount}</span>,
    },
    {
      key: 'warningCount',
      header: 'Warning',
      render: (r) => <span className="font-medium text-amber-600">{r.warningCount}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        description="Camera availability, detection trends, and fault comparisons."
        breadcrumbs={[
          { label: 'Dashboard', to: isAdmin ? ROUTES.ADMIN.DASHBOARD : ROUTES.USER.DASHBOARD },
          { label: title },
        ]}
        actions={
          <Tabs value={granularity} onValueChange={(v) => setGranularity(v as typeof granularity)}>
            <TabsList>
              <TabsTrigger value="daily">Daily</TabsTrigger>
              <TabsTrigger value="weekly">Weekly</TabsTrigger>
              <TabsTrigger value="monthly">Monthly</TabsTrigger>
            </TabsList>
          </Tabs>
        }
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
            options={(orgsData?.items ?? []).map((o) => ({ label: o.name, value: o.id }))}
            className="w-48"
          />
        )}
        <FilterDropdown
          value={siteFilter}
          onChange={setSiteFilter}
          allLabel="All Sites"
          options={(sitesData?.items ?? [])
            .filter((s) => orgFilter === 'ALL' || s.organizationId === orgFilter)
            .map((s) => ({ label: s.name, value: s.id }))}
          className="w-48"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Average Uptime"
          value={`${data.availabilitySummary.averageUptimePercent}%`}
          icon={<Wifi className="h-5 w-5" />}
          accentColor="secondary"
        />
        <StatCard
          title="Online Hours"
          value={data.availabilitySummary.totalOnlineHours}
          icon={<Activity className="h-5 w-5" />}
          accentColor="primary"
        />
        <StatCard
          title="Offline Hours"
          value={data.availabilitySummary.totalOfflineHours}
          icon={<ShieldAlert className="h-5 w-5" />}
          accentColor="danger"
        />
        <StatCard
          title="Avg Resolution Time"
          value={`${data.availabilitySummary.mttrMinutes}m`}
          icon={<Clock className="h-5 w-5" />}
          accentColor="accent"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <CameraAvailabilityChart data={trendData} title="Camera Uptime Trend" />
        <DetectionTrendChart data={trendData} title="Detection Statistics" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <FaultSeverityChart
          data={data.severityDistribution}
          title="Fault Severity Distribution"
          description="Proportion of critical, warning, and info events"
        />
        <div className="lg:col-span-2">
          <FaultSeverityChart
            data={data.siteDetectionComparison}
            title="Site-wise Detection Comparison"
            description="Total detected events per monitored site"
          />
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900">Camera-wise Event Comparison</h2>
        <DataTable
          data={data.cameraEventCounts}
          columns={camColumns}
          keyExtractor={(r) => r.cameraId}
        />
      </div>
    </div>
  );
}
