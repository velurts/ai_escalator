import { useState } from 'react';
import { DataTable, type ColumnDef } from '@/components/common/DataTable';
import { DateRangeFilter } from '@/components/common/DateRangeFilter';
import { FilterDropdown } from '@/components/common/FilterDropdown';
import { PageHeader } from '@/components/common/PageHeader';
import { SearchInput } from '@/components/common/SearchInput';
import { SeverityBadge } from '@/components/common/SeverityBadge';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ROUTES } from '@/config/routes';
import { useCameras } from '@/queries/cameraQueries';
import { useDetectionHistory } from '@/queries/faultQueries';
import { useSites } from '@/queries/siteQueries';
import { useAppSelector } from '@/store/hooks';
import type { DetectionEvent } from '@/types';
import { getReadableErrorMessage } from '@/utils/errorHandler';
import { formatDateTime, formatDuration } from '@/utils/formatters';

export function DetectionHistoryPage() {
  const user = useAppSelector((s) => s.auth.user);
  const [search, setSearch] = useState('');
  const [siteFilter, setSiteFilter] = useState('ALL');
  const [cameraFilter, setCameraFilter] = useState('ALL');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });
  const [page, setPage] = useState(1);

  const { data: sitesData } = useSites({ organizationId: user?.organizationId, pageSize: 100 });
  const { data: camerasData } = useCameras({ organizationId: user?.organizationId, pageSize: 100 });
  const { data, isLoading, isError, error, refetch } = useDetectionHistory({
    page,
    pageSize: 10,
    search,
    organizationId: user?.organizationId,
    siteId: siteFilter,
    cameraId: cameraFilter,
    severity: severityFilter,
    startDate: dateRange.startDate,
    endDate: dateRange.endDate,
  });

  const columns: ColumnDef<DetectionEvent>[] = [
    {
      key: 'eventId',
      header: 'Event ID',
      render: (d) => <span className="font-mono text-xs font-semibold text-slate-700">{d.eventId}</span>,
    },
    {
      key: 'cameraName',
      header: 'Camera',
      render: (d) => (
        <div>
          <p className="text-sm font-medium text-slate-900">{d.cameraName}</p>
          <p className="text-xs text-slate-500">{d.siteName}</p>
        </div>
      ),
    },
    {
      key: 'eventName',
      header: 'Event Name',
      render: (d) => (
        <div>
          <p className="font-medium text-slate-900">{d.eventName}</p>
          <p className="text-xs text-slate-500">{d.eventCategory}</p>
        </div>
      ),
    },
    {
      key: 'severity',
      header: 'Severity',
      render: (d) => <SeverityBadge severity={d.severity} />,
    },
    {
      key: 'detectionTime',
      header: 'Detection Time',
      render: (d) => <span className="text-xs text-slate-500">{formatDateTime(d.detectionTime)}</span>,
    },
    {
      key: 'durationSeconds',
      header: 'Duration',
      render: (d) => <span className="text-xs text-slate-600">{formatDuration(d.durationSeconds)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (d) => <StatusBadge status={d.status} />,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Detection History"
        description="Historical log of AI vision events across your assigned cameras and sites."
        breadcrumbs={[
          { label: 'Dashboard', to: ROUTES.USER.DASHBOARD },
          { label: 'Detection History' },
        ]}
      />

      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="Search event ID, camera, or event name..."
            className="w-full lg:max-w-sm"
          />
          <DateRangeFilter
            startDate={dateRange.startDate}
            endDate={dateRange.endDate}
            onChange={(r) => {
              setDateRange(r);
              setPage(1);
            }}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <FilterDropdown
            value={siteFilter}
            onChange={(v) => {
              setSiteFilter(v);
              setPage(1);
            }}
            allLabel="All Sites"
            options={(sitesData?.items ?? []).map((s) => ({ label: s.name, value: s.id }))}
            className="w-44"
          />
          <FilterDropdown
            value={cameraFilter}
            onChange={(v) => {
              setCameraFilter(v);
              setPage(1);
            }}
            allLabel="All Cameras"
            options={(camerasData?.items ?? []).map((c) => ({ label: c.name, value: c.id }))}
            className="w-48"
          />
          <FilterDropdown
            value={severityFilter}
            onChange={(v) => {
              setSeverityFilter(v);
              setPage(1);
            }}
            allLabel="All Severities"
            options={[
              { label: 'Critical', value: 'Critical' },
              { label: 'Warning', value: 'Warning' },
              { label: 'Information', value: 'Information' },
            ]}
            className="w-40"
          />
        </div>
      </div>

      <DataTable
        data={data?.items ?? []}
        columns={columns}
        keyExtractor={(d) => d.id}
        isLoading={isLoading}
        isError={isError}
        errorMessage={getReadableErrorMessage(error, 'Unable to load detection history.')}
        onRetry={() => void refetch()}
        page={data?.page ?? page}
        pageSize={data?.pageSize ?? 10}
        total={data?.total ?? 0}
        totalPages={data?.totalPages ?? 1}
        onPageChange={setPage}
      />
    </div>
  );
}
