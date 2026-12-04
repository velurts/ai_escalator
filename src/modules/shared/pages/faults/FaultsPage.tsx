import { useState } from 'react';
import { ChevronLeft, ChevronRight, Eye, Video } from 'lucide-react';
import { Button } from '@/modules/shared/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/modules/shared/components/ui/dialog';
import { FaultEvidenceViewer } from '@/modules/shared/components/faults/FaultEvidenceViewer';
import { DataTable, type ColumnDef } from '@/modules/shared/components/common/DataTable';
import { DateRangeFilter } from '@/modules/shared/components/common/DateRangeFilter';
import { EquipmentBadge } from '@/modules/shared/components/common/EquipmentBadge';
import { FilterDropdown } from '@/modules/shared/components/common/FilterDropdown';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { SearchInput } from '@/modules/shared/components/common/SearchInput';
import { StatusBadge } from '@/modules/shared/components/common/StatusBadge';
import { ROUTES } from '@/config/routes';
import { useAuth } from '@/modules/shared/hooks/useAuth';
import { useCameras } from '@/modules/shared/queries/cameraQueries';
import { useFaults } from '@/modules/shared/queries/faultQueries';
import { useSites } from '@/modules/admin/queries/siteQueries';
import { useAppSelector } from '@/redux/hooks';
import type { Fault } from '@/modules/shared/types';
import { getReadableErrorMessage } from '@/modules/shared/utils/errorHandler';
import { formatDateTime, formatDuration } from '@/modules/shared/utils/formatters';

interface FaultsPageProps {
  isAdmin?: boolean;
  defaultSeverity?: string;
  title?: string;
}

export function FaultsPage({
  isAdmin: _isAdmin = true,
  defaultSeverity = 'ALL',
  title = 'Fault Monitoring',
}: FaultsPageProps) {
  const user = useAppSelector((s) => s.auth.user);
  const { isSuperAdmin, isAdmin: isOrgAdmin } = useAuth();
  const [search, setSearch] = useState('');
  const [siteFilter, setSiteFilter] = useState('ALL');
  const [cameraFilter, setCameraFilter] = useState('ALL');
  const [equipmentFilter, setEquipmentFilter] = useState('ALL');
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });
  const [page, setPage] = useState(1);
  const [selectedFault, setSelectedFault] = useState<Fault | null>(null);
  const [evidenceTab, setEvidenceTab] = useState<'video' | 'snapshot'>('video');

  const { data: sitesData } = useSites({
    organizationId: isSuperAdmin ? undefined : user?.organizationId,
    pageSize: 100,
  });
  const { data: camerasData } = useCameras({
    organizationId: isSuperAdmin ? undefined : user?.organizationId,
    pageSize: 100,
  });
  const { data, isLoading, isError, error, refetch } = useFaults({
    page,
    pageSize: 10,
    search,
    organizationId: isSuperAdmin ? undefined : user?.organizationId,
    siteId: siteFilter,
    cameraId: cameraFilter,
    equipmentType: equipmentFilter as 'ALL' | 'LIFT' | 'ESCALATOR',
    severity: defaultSeverity !== 'ALL' ? defaultSeverity : undefined,
    startDate: dateRange.startDate,
    endDate: dateRange.endDate,
  });

  const sites = (sitesData?.items ?? []).filter(
    (s) =>
      isSuperAdmin ||
      isOrgAdmin ||
      !user?.assignedSiteIds.length ||
      user.assignedSiteIds.includes(s.id)
  );
  const cameras = (camerasData?.items ?? []).filter(
    (c) =>
      (isSuperAdmin ||
        isOrgAdmin ||
        !user?.assignedSiteIds.length ||
        (c.siteId ? user.assignedSiteIds.includes(c.siteId) : false)) &&
      (siteFilter === 'ALL' || c.siteId === siteFilter)
  );
  const visibleFaults = (data?.items ?? []).filter(
    (f) =>
      isSuperAdmin ||
      isOrgAdmin ||
      !user?.assignedSiteIds.length ||
      user.assignedSiteIds.includes(f.siteId)
  );
  const dashboardRoute = isSuperAdmin
    ? ROUTES.SUPER_ADMIN.DASHBOARD
    : isOrgAdmin
    ? ROUTES.ADMIN.DASHBOARD
    : ROUTES.USER.DASHBOARD;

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
      key: 'equipmentType',
      header: 'Equipment',
      render: (f) => <EquipmentBadge equipmentType={f.equipmentType} />,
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
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <Button
            variant="outline"
            size="sm"
            className="h-7 px-2 text-xs"
            onClick={() => {
              setEvidenceTab('video');
              setSelectedFault(f);
            }}
          >
            <Video className="h-3.5 w-3.5 text-[#123B32]" />
            Video
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs"
            onClick={() => {
              setEvidenceTab('snapshot');
              setSelectedFault(f);
            }}
          >
            <Eye className="h-3.5 w-3.5" />
            Inspect
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={title}
        description="AI-detected camera faults and anomalies supplied by the backend detection pipeline."
        breadcrumbs={[
          { label: 'Dashboard', to: dashboardRoute },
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
              setCameraFilter('ALL');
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
          <FilterDropdown
            value={equipmentFilter}
            onChange={(v) => {
              setEquipmentFilter(v);
              setPage(1);
            }}
            allLabel="All Equipment"
            options={[
              { label: 'Lift', value: 'LIFT' },
              { label: 'Escalator', value: 'ESCALATOR' },
            ]}
            className="w-40"
          />
        </div>
      </div>

      <DataTable
        data={visibleFaults}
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
        onRowClick={(f) => {
          setEvidenceTab('video');
          setSelectedFault(f);
        }}
      />

      <Dialog open={Boolean(selectedFault)} onOpenChange={(open) => !open && setSelectedFault(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
              <DialogTitle>{selectedFault?.eventName}</DialogTitle>
              {selectedFault && (data?.items ?? []).length > 1 && (() => {
                const list = data?.items ?? [];
                const idx = list.findIndex((item) => item.id === selectedFault.id);
                const prevFault = idx > 0 ? list[idx - 1] : null;
                const nextFault = idx >= 0 && idx < list.length - 1 ? list[idx + 1] : null;
                return (
                  <div className="flex items-center gap-1 rounded-[8px] border border-[#E2E8F0] bg-slate-50 p-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs"
                      disabled={!prevFault}
                      onClick={() => prevFault && setSelectedFault(prevFault)}
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Prev
                    </Button>
                    <span className="px-2 text-xs font-medium text-slate-600">
                      {idx + 1} / {list.length}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs"
                      disabled={!nextFault}
                      onClick={() => nextFault && setSelectedFault(nextFault)}
                    >
                      Next
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                );
              })()}
            </div>
          </DialogHeader>
          {selectedFault && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={selectedFault.status} />
                <span className="font-mono text-xs text-slate-500">{selectedFault.eventId}</span>
              </div>
              <p className="text-sm text-slate-700">{selectedFault.description}</p>

              <FaultEvidenceViewer
                key={`${selectedFault.id}-${evidenceTab}`}
                fault={selectedFault}
                defaultTab={evidenceTab}
              />

              <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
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
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
