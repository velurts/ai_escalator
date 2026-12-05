import { useState } from 'react';
import { Activity, Camera as CameraIcon, Eye, Video } from 'lucide-react';
import { Button } from '@/modules/shared/components/ui/button';
import { Card } from '@/modules/shared/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/modules/shared/components/ui/dialog';
import { DataTable, type ColumnDef } from '@/modules/shared/components/common/DataTable';
import { DateRangeFilter } from '@/modules/shared/components/common/DateRangeFilter';
import { EquipmentBadge } from '@/modules/shared/components/common/EquipmentBadge';
import { FilterDropdown } from '@/modules/shared/components/common/FilterDropdown';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { SearchInput } from '@/modules/shared/components/common/SearchInput';
import { StatusBadge } from '@/modules/shared/components/common/StatusBadge';
import { FaultEvidenceViewer } from '@/modules/shared/components/faults/FaultEvidenceViewer';
import { ROUTES } from '@/config/routes';
import { useAuth } from '@/modules/shared/hooks/useAuth';
import { useCameras } from '@/modules/shared/queries/cameraQueries';
import { useFaults } from '@/modules/shared/queries/faultQueries';
import { useSites } from '@/modules/admin/queries/siteQueries';
import { useAppSelector } from '@/redux/hooks';
import type { EquipmentTypeFilter, Fault } from '@/modules/shared/types';
import { getReadableErrorMessage } from '@/modules/shared/utils/errorHandler';
import { formatDateTime, formatDuration } from '@/modules/shared/utils/formatters';
import { cn } from '@/modules/shared/utils/cn';

export function CameraEventsPage() {
  const user = useAppSelector((s) => s.auth.user);
  const { isSuperAdmin, isAdmin: isOrgAdmin } = useAuth();

  const [search, setSearch] = useState('');
  const [siteFilter, setSiteFilter] = useState('ALL');
  const [cameraFilter, setCameraFilter] = useState('ALL');
  const [equipmentFilter, setEquipmentFilter] = useState<EquipmentTypeFilter>('ALL');
  const [dateRange, setDateRange] = useState({ startDate: '', endDate: '' });
  const [page, setPage] = useState(1);
  const [selectedFault, setSelectedFault] = useState<Fault | null>(null);
  const [evidenceTab, setEvidenceTab] = useState<'video' | 'snapshot'>('video');

  const scopedOrgId = isSuperAdmin ? undefined : user?.organizationId;

  const { data: sitesData } = useSites({
    organizationId: scopedOrgId,
    pageSize: 100,
  });
  const { data: camerasData } = useCameras({
    organizationId: scopedOrgId,
    siteId: siteFilter,
    equipmentType: equipmentFilter,
    pageSize: 100,
  });
  // Fetch all scoped events (for per-camera counts across date/site/equipment filters)
  const { data: allEventsData } = useFaults({
    page: 1,
    pageSize: 500,
    organizationId: scopedOrgId,
    siteId: siteFilter,
    equipmentType: equipmentFilter,
    startDate: dateRange.startDate,
    endDate: dateRange.endDate,
  });
  // Fetch paginated events for the selected camera + search
  const { data, isLoading, isError, error, refetch } = useFaults({
    page,
    pageSize: 10,
    search,
    organizationId: scopedOrgId,
    siteId: siteFilter,
    cameraId: cameraFilter,
    equipmentType: equipmentFilter,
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
      isSuperAdmin ||
      isOrgAdmin ||
      !user?.assignedSiteIds.length ||
      (c.siteId ? user.assignedSiteIds.includes(c.siteId) : false)
  );
  const allEvents = (allEventsData?.items ?? []).filter(
    (f) =>
      isSuperAdmin ||
      isOrgAdmin ||
      !user?.assignedSiteIds.length ||
      user.assignedSiteIds.includes(f.siteId)
  );
  const visibleEvents = (data?.items ?? []).filter(
    (f) =>
      isSuperAdmin ||
      isOrgAdmin ||
      !user?.assignedSiteIds.length ||
      user.assignedSiteIds.includes(f.siteId)
  );

  const eventCountByCamera = allEvents.reduce<Record<string, { total: number; active: number }>>(
    (acc, ev) => {
      if (!acc[ev.cameraId]) {
        acc[ev.cameraId] = { total: 0, active: 0 };
      }
      acc[ev.cameraId].total += 1;
      if (ev.status === 'Active') {
        acc[ev.cameraId].active += 1;
      }
      return acc;
    },
    {}
  );

  const dashboardRoute = isSuperAdmin
    ? ROUTES.SUPER_ADMIN.DASHBOARD
    : isOrgAdmin
    ? ROUTES.ADMIN.DASHBOARD
    : ROUTES.USER.DASHBOARD;

  const eventColumns: ColumnDef<Fault>[] = [
    {
      key: 'eventId',
      header: 'Event ID',
      render: (f) => <span className="font-mono text-xs font-semibold text-slate-700">{f.eventId}</span>,
    },
    {
      key: 'eventName',
      header: 'Event',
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

  const selectedCameraObj = cameras.find((c) => c.id === cameraFilter) ?? null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Camera Events"
        description="View event counts per camera and inspect all detected events across sites and dates."
        breadcrumbs={[
          { label: 'Dashboard', to: dashboardRoute },
          { label: 'Camera Events' },
        ]}
      />

      {/* Camera-wise Event Counts */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#16A36A]" />
            <h2 className="text-sm font-semibold text-slate-900">
              Events by Camera ({cameras.length} Cameras · {allEvents.length} Total Events)
            </h2>
          </div>
          {cameraFilter !== 'ALL' && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setCameraFilter('ALL');
                setPage(1);
              }}
            >
              Show All Cameras
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {cameras.map((cam) => {
            const counts = eventCountByCamera[cam.id] ?? { total: 0, active: 0 };
            const isSelected = cameraFilter === cam.id;
            return (
              <Card
                key={cam.id}
                onClick={() => {
                  setCameraFilter(isSelected ? 'ALL' : cam.id);
                  setPage(1);
                }}
                className={cn(
                  'p-3.5 cursor-pointer transition-all hover:border-[#16A36A]/60',
                  isSelected && 'border-[#16A36A] bg-emerald-50/40 ring-1 ring-[#16A36A]/30'
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#123B32]/10 text-[#123B32]">
                      <CameraIcon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{cam.name}</p>
                      <p className="truncate text-xs text-slate-500">{cam.siteName}</p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      'shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold',
                      counts.total > 0
                        ? 'bg-[#123B32] text-white'
                        : 'bg-slate-100 text-slate-500'
                    )}
                  >
                    {counts.total} {counts.total === 1 ? 'Event' : 'Events'}
                  </span>
                </div>
                <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
                  <EquipmentBadge equipmentType={cam.equipmentType} />
                  <span className="text-[11px] font-medium text-slate-500">
                    {counts.active > 0 ? (
                      <span className="text-amber-600">{counts.active} active</span>
                    ) : (
                      'No active faults'
                    )}
                  </span>
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-white p-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="Search by Event ID, camera, or event..."
            className="w-full sm:w-64"
          />
          <FilterDropdown
            value={siteFilter}
            onChange={(v) => {
              setSiteFilter(v);
              setCameraFilter('ALL');
              setPage(1);
            }}
            allLabel="All Sites"
            options={sites.map((s) => ({ label: s.name, value: s.id }))}
            className="w-44"
          />
          <FilterDropdown
            value={cameraFilter}
            onChange={(v) => {
              setCameraFilter(v);
              setPage(1);
            }}
            allLabel="All Cameras"
            options={cameras.map((c) => ({
              label: `${c.name} (${eventCountByCamera[c.id]?.total ?? 0})`,
              value: c.id,
            }))}
            className="w-56"
          />
          <FilterDropdown
            value={equipmentFilter}
            onChange={(v) => {
              setEquipmentFilter(v as EquipmentTypeFilter);
              setCameraFilter('ALL');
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
        <DateRangeFilter
          startDate={dateRange.startDate}
          endDate={dateRange.endDate}
          onChange={(r) => {
            setDateRange(r);
            setPage(1);
          }}
        />
      </div>

      {/* Events Table */}
      <div className="space-y-2">
        <p className="text-xs font-medium text-slate-500">
          {selectedCameraObj
            ? `Showing events for ${selectedCameraObj.name} (${data?.total ?? visibleEvents.length} total)`
            : `Showing all camera events (${data?.total ?? visibleEvents.length} total)`}
        </p>
        <DataTable
          data={visibleEvents}
          columns={eventColumns}
          keyExtractor={(f) => f.id}
          isLoading={isLoading}
          isError={isError}
          errorMessage={getReadableErrorMessage(error, 'Unable to load camera events.')}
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
      </div>

      {/* Event Evidence Modal */}
      <Dialog open={Boolean(selectedFault)} onOpenChange={(open) => !open && setSelectedFault(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{selectedFault?.eventName}</DialogTitle>
          </DialogHeader>
          {selectedFault && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-semibold text-slate-600">
                  {selectedFault.eventId}
                </span>
                <EquipmentBadge equipmentType={selectedFault.equipmentType} />
                <StatusBadge status={selectedFault.status} />
                <span className="text-xs text-slate-500">
                  {selectedFault.cameraName} • {selectedFault.siteName}
                </span>
              </div>
              <FaultEvidenceViewer
                key={`${selectedFault.id}-${evidenceTab}`}
                fault={selectedFault}
                defaultTab={evidenceTab}
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
