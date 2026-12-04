import { useState } from 'react';
import { toast } from 'sonner';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DataTable, type ColumnDef } from '@/components/common/DataTable';
import { DateRangeFilter } from '@/components/common/DateRangeFilter';
import { ExportButton } from '@/components/common/ExportButton';
import { FilterDropdown } from '@/components/common/FilterDropdown';
import { PageHeader } from '@/components/common/PageHeader';
import { SeverityBadge } from '@/components/common/SeverityBadge';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ROUTES } from '@/config/routes';
import { useAlerts } from '@/queries/alertQueries';
import { useCameras } from '@/queries/cameraQueries';
import { useFaults } from '@/queries/faultQueries';
import { useSites } from '@/queries/siteQueries';
import { useAppSelector } from '@/store/hooks';
import type { Alert, Camera, Fault, Site } from '@/types';
import { exportToCsv, printReport } from '@/utils/export';
import { formatDateTime, formatDuration } from '@/utils/formatters';

type ReportTab = 'camera-status' | 'fault-history' | 'alerts' | 'sites';

export function ReportsPage({
  isAdmin = true,
  defaultTab = 'camera-status',
  title = 'Reports & Exports',
}: {
  isAdmin?: boolean;
  defaultTab?: ReportTab;
  title?: string;
}) {
  const user = useAppSelector((s) => s.auth.user);
  const [tab, setTab] = useState<ReportTab>(defaultTab);
  const [siteFilter, setSiteFilter] = useState('ALL');
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });

  const orgScope = isAdmin ? undefined : user?.organizationId;

  const { data: camerasData, isLoading: camsLoading } = useCameras({
    organizationId: orgScope,
    siteId: siteFilter,
    pageSize: 100,
  });
  const { data: faultsData, isLoading: faultsLoading } = useFaults({
    organizationId: orgScope,
    siteId: siteFilter,
    startDate: dateRange.startDate,
    endDate: dateRange.endDate,
    pageSize: 100,
  });
  const { data: alertsData, isLoading: alertsLoading } = useAlerts({
    organizationId: orgScope,
    siteId: siteFilter,
    startDate: dateRange.startDate,
    endDate: dateRange.endDate,
    pageSize: 100,
  });
  const { data: sitesData, isLoading: sitesLoading } = useSites({
    organizationId: orgScope,
    pageSize: 100,
  });

  const cameras = camerasData?.items ?? [];
  const faults = faultsData?.items ?? [];
  const alerts = alertsData?.items ?? [];
  const sites = sitesData?.items ?? [];

  const handleExport = () => {
    if (tab === 'camera-status') {
      exportToCsv(
        cameras.map((c) => ({
          id: c.id,
          name: c.name,
          referenceId: c.referenceId,
          site: c.siteName,
          location: c.location,
          connectionStatus: c.connectionStatus,
          aiStatus: c.aiProcessingStatus,
        })),
        'camera-status-report'
      );
    } else if (tab === 'fault-history') {
      exportToCsv(
        faults.map((f) => ({
          eventId: f.eventId,
          eventName: f.eventName,
          camera: f.cameraName,
          site: f.siteName,
          severity: f.severity,
          timestamp: f.detectionTimestamp,
          status: f.status,
        })),
        'fault-history-report'
      );
    } else if (tab === 'alerts') {
      exportToCsv(
        alerts.map((a) => ({
          id: a.id,
          title: a.title,
          camera: a.cameraName,
          site: a.siteName,
          severity: a.severity,
          status: a.status,
          assignedTo: a.assignedToName ?? 'Unassigned',
        })),
        'alert-report'
      );
    } else {
      exportToCsv(
        sites.map((s) => ({
          id: s.id,
          name: s.name,
          organization: s.organizationName,
          city: s.city,
          cameras: s.cameraCount,
          status: s.status,
        })),
        'site-camera-report'
      );
    }
    toast.success('Report exported to CSV.');
  };

  const camCols: ColumnDef<Camera>[] = [
    { key: 'name', header: 'Camera', render: (c) => <span className="font-medium">{c.name}</span> },
    { key: 'siteName', header: 'Site', render: (c) => <span className="text-xs">{c.siteName}</span> },
    { key: 'connectionStatus', header: 'Status', render: (c) => <StatusBadge status={c.connectionStatus} /> },
    { key: 'aiProcessingStatus', header: 'AI Status', render: (c) => <StatusBadge status={c.aiProcessingStatus} /> },
  ];

  const faultCols: ColumnDef<Fault>[] = [
    { key: 'eventId', header: 'Event ID', render: (f) => <span className="font-mono text-xs">{f.eventId}</span> },
    { key: 'eventName', header: 'Fault', render: (f) => <span className="font-medium">{f.eventName}</span> },
    { key: 'severity', header: 'Severity', render: (f) => <SeverityBadge severity={f.severity} /> },
    { key: 'durationSeconds', header: 'Duration', render: (f) => <span className="text-xs">{formatDuration(f.durationSeconds)}</span> },
    { key: 'detectionTimestamp', header: 'Detected At', render: (f) => <span className="text-xs">{formatDateTime(f.detectionTimestamp)}</span> },
  ];

  const alertCols: ColumnDef<Alert>[] = [
    { key: 'title', header: 'Alert', render: (a) => <span className="font-medium">{a.title}</span> },
    { key: 'severity', header: 'Severity', render: (a) => <SeverityBadge severity={a.severity} /> },
    { key: 'status', header: 'Status', render: (a) => <StatusBadge status={a.status} /> },
    { key: 'createdAt', header: 'Created', render: (a) => <span className="text-xs">{formatDateTime(a.createdAt)}</span> },
  ];

  const siteCols: ColumnDef<Site>[] = [
    { key: 'name', header: 'Site', render: (s) => <span className="font-medium">{s.name}</span> },
    { key: 'organizationName', header: 'Organization', render: (s) => <span className="text-xs">{s.organizationName}</span> },
    { key: 'cameraCount', header: 'Cameras', render: (s) => <span className="font-semibold">{s.cameraCount}</span> },
    { key: 'status', header: 'Status', render: (s) => <StatusBadge status={s.status} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={title}
        description="Generate, filter, print, and export camera monitoring reports."
        breadcrumbs={[
          { label: 'Dashboard', to: isAdmin ? ROUTES.ADMIN.DASHBOARD : ROUTES.USER.DASHBOARD },
          { label: title },
        ]}
        actions={<ExportButton onExportCsv={handleExport} onPrint={printReport} />}
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs value={tab} onValueChange={(v) => setTab(v as ReportTab)}>
          <TabsList>
            <TabsTrigger value="camera-status">Camera Status</TabsTrigger>
            <TabsTrigger value="fault-history">Fault History</TabsTrigger>
            <TabsTrigger value="alerts">Alert Report</TabsTrigger>
            <TabsTrigger value="sites">Site Report</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex flex-wrap items-center gap-2">
          <FilterDropdown
            value={siteFilter}
            onChange={setSiteFilter}
            allLabel="All Sites"
            options={sites.map((s) => ({ label: s.name, value: s.id }))}
            className="w-44"
          />
          <DateRangeFilter
            startDate={dateRange.startDate}
            endDate={dateRange.endDate}
            onChange={setDateRange}
          />
        </div>
      </div>

      {tab === 'camera-status' && (
        <DataTable data={cameras} columns={camCols} keyExtractor={(c) => c.id} isLoading={camsLoading} />
      )}
      {tab === 'fault-history' && (
        <DataTable data={faults} columns={faultCols} keyExtractor={(f) => f.id} isLoading={faultsLoading} />
      )}
      {tab === 'alerts' && (
        <DataTable data={alerts} columns={alertCols} keyExtractor={(a) => a.id} isLoading={alertsLoading} />
      )}
      {tab === 'sites' && (
        <DataTable data={sites} columns={siteCols} keyExtractor={(s) => s.id} isLoading={sitesLoading} />
      )}
    </div>
  );
}
