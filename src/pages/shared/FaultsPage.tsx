import { useState } from 'react';
import { Eye, Image as ImageIcon, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DataTable, type ColumnDef } from '@/components/common/DataTable';
import { DateRangeFilter } from '@/components/common/DateRangeFilter';
import { FilterDropdown } from '@/components/common/FilterDropdown';
import { PageHeader } from '@/components/common/PageHeader';
import { SearchInput } from '@/components/common/SearchInput';
import { SeverityBadge } from '@/components/common/SeverityBadge';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ROUTES } from '@/config/routes';
import { useCameras } from '@/queries/cameraQueries';
import { useFaults } from '@/queries/faultQueries';
import { useSites } from '@/queries/siteQueries';
import { useAppSelector } from '@/store/hooks';
import type { Fault } from '@/types';
import { getReadableErrorMessage } from '@/utils/errorHandler';
import { formatDateTime, formatDuration } from '@/utils/formatters';

interface FaultsPageProps {
  isAdmin?: boolean;
  defaultSeverity?: string;
  title?: string;
}

export function FaultsPage({
  isAdmin = true,
  defaultSeverity = 'ALL',
  title = 'Fault Monitoring',
}: FaultsPageProps) {
  const user = useAppSelector((s) => s.auth.user);
  const [search, setSearch] = useState('');
  const [severity, setSeverity] = useState(defaultSeverity);
  const [siteFilter, setSiteFilter] = useState('ALL');
  const [cameraFilter, setCameraFilter] = useState('ALL');
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });
  const [page, setPage] = useState(1);
  const [selectedFault, setSelectedFault] = useState<Fault | null>(null);

  const { data: sitesData } = useSites({ pageSize: 100 });
  const { data: camerasData } = useCameras({ pageSize: 100 });
  const { data, isLoading, isError, error, refetch } = useFaults({
    page,
    pageSize: 10,
    search,
    organizationId: isAdmin ? undefined : user?.organizationId,
    siteId: siteFilter,
    cameraId: cameraFilter,
    severity: defaultSeverity !== 'ALL' ? defaultSeverity : severity,
    startDate: dateRange.startDate,
    endDate: dateRange.endDate,
  });

  const sites = sitesData?.items ?? [];
  const cameras = camerasData?.items ?? [];

  const columns: ColumnDef<Fault>[] = [
    {
      key: 'eventId',
      header: 'Event ID',
      render: (f) => <span className="font-mono text-xs font-semibold text-slate-700">{f.eventId}</span>,
    },
    {
      key: 'eventName',
      header: 'Detected Event',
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
      key: 'severity',
      header: 'Severity',
      render: (f) => <SeverityBadge severity={f.severity} />,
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
        <Button
          variant="ghost"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            setSelectedFault(f);
          }}
        >
          <Eye className="h-3.5 w-3.5" />
          Inspect
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={title}
        description="AI-detected camera faults and anomalies supplied by the backend detection pipeline."
        breadcrumbs={[
          { label: 'Dashboard', to: isAdmin ? ROUTES.ADMIN.DASHBOARD : ROUTES.USER.DASHBOARD },
          { label: title },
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
            placeholder="Search by Event ID, camera, or fault description..."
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
            options={sites.map((s) => ({ label: s.name, value: s.id }))}
            className="w-48"
          />
          <FilterDropdown
            value={cameraFilter}
            onChange={(v) => {
              setCameraFilter(v);
              setPage(1);
            }}
            allLabel="All Cameras"
            options={cameras.map((c) => ({ label: c.name, value: c.id }))}
            className="w-52"
          />
          {defaultSeverity === 'ALL' && (
            <FilterDropdown
              value={severity}
              onChange={(v) => {
                setSeverity(v);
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
          )}
        </div>
      </div>

      <DataTable
        data={data?.items ?? []}
        columns={columns}
        keyExtractor={(f) => f.id}
        isLoading={isLoading}
        isError={isError}
        errorMessage={getReadableErrorMessage(error, 'Unable to load detected faults.')}
        onRetry={() => void refetch()}
        page={data?.page ?? page}
        pageSize={data?.pageSize ?? 10}
        total={data?.total ?? 0}
        totalPages={data?.totalPages ?? 1}
        onPageChange={setPage}
        onRowClick={(f) => setSelectedFault(f)}
      />

      <Dialog open={Boolean(selectedFault)} onOpenChange={(open) => !open && setSelectedFault(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{selectedFault?.eventName}</DialogTitle>
          </DialogHeader>
          {selectedFault && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <SeverityBadge severity={selectedFault.severity} />
                <StatusBadge status={selectedFault.status} />
                <span className="font-mono text-xs text-slate-500">{selectedFault.eventId}</span>
              </div>
              <p className="text-sm text-slate-700">{selectedFault.description}</p>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-[8px] border border-[#E2E8F0] p-3">
                  <p className="text-slate-500">Camera</p>
                  <p className="font-semibold text-slate-900">{selectedFault.cameraName}</p>
                </div>
                <div className="rounded-[8px] border border-[#E2E8F0] p-3">
                  <p className="text-slate-500">Site</p>
                  <p className="font-semibold text-slate-900">{selectedFault.siteName}</p>
                </div>
                <div className="rounded-[8px] border border-[#E2E8F0] p-3">
                  <p className="text-slate-500">Detection Timestamp</p>
                  <p className="font-semibold text-slate-900">
                    {formatDateTime(selectedFault.detectionTimestamp)}
                  </p>
                </div>
                <div className="rounded-[8px] border border-[#E2E8F0] p-3">
                  <p className="text-slate-500">Duration</p>
                  <p className="font-semibold text-slate-900">
                    {formatDuration(selectedFault.durationSeconds)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex flex-col items-center justify-center rounded-[10px] border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
                  <ImageIcon className="mb-2 h-7 w-7 text-slate-400" />
                  <p className="text-xs font-semibold text-slate-700">Evidence Snapshot</p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {selectedFault.evidenceSnapshotUrl || 'Snapshot preview provided by backend evidence API'}
                  </p>
                </div>
                <div className="flex flex-col items-center justify-center rounded-[10px] border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
                  <Video className="mb-2 h-7 w-7 text-slate-400" />
                  <p className="text-xs font-semibold text-slate-700">Evidence Video Clip</p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {selectedFault.evidenceVideoUrl || 'Clip playback URL provided by backend evidence API'}
                  </p>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
