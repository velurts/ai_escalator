import { useState } from 'react';
import { RefreshCw, RotateCcw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/modules/shared/components/ui/button';
import { EmptyState } from '@/modules/shared/components/common/EmptyState';
import { ErrorState } from '@/modules/shared/components/common/ErrorState';
import { FilterDropdown } from '@/modules/shared/components/common/FilterDropdown';
import { LoadingSkeleton } from '@/modules/shared/components/common/LoadingSkeleton';
import { Pagination } from '@/modules/shared/components/common/Pagination';
import { SearchInput } from '@/modules/shared/components/common/SearchInput';
import { AlertLocationCell } from '@/modules/shared/components/alerts/AlertBadges';
import { LiveStreamCard } from '@/modules/shared/components/devices/LiveStreamCard';
import { ROUTES } from '@/config/routes';
import { useDebounce } from '@/modules/shared/hooks/useDebounce';
import { useDevices } from '@/modules/shared/queries/deviceQueries';
import { useAllPlaces } from '@/modules/shared/queries/placeQueries';
import { getDeviceErrorMessage } from '@/modules/shared/services/deviceService';
import type { EquipmentTypeFilter } from '@/modules/shared/types';
import { DEVICE_STATUS_BADGE_CLASSES, DEVICE_STATUS_LABELS } from '@/modules/super-admin/pages/devices/deviceConstants';

interface AdminLiveMonitoringViewProps {
  orgId?: string;
  panelMode?: 'admin' | 'user';
  defaultEquipmentType?: EquipmentTypeFilter;
}

const PAGE_SIZE = 9;

export function AdminLiveMonitoringView({
  orgId,
  panelMode = 'admin',
  defaultEquipmentType = 'ALL',
}: AdminLiveMonitoringViewProps) {
  const navigate = useNavigate();
  const isUserMode = panelMode === 'user';
  const queryEnabled = isUserMode || Boolean(orgId);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [placeFilter, setPlaceFilter] = useState('ALL');
  const [equipmentType, setEquipmentType] = useState<EquipmentTypeFilter>(defaultEquipmentType);
  const [page, setPage] = useState(1);

  const { data: places = [] } = useAllPlaces(
    {
      ...(isUserMode ? {} : { orgId }),
      status: isUserMode ? 'active' : 'all',
    },
    queryEnabled
  );

  const { data, isLoading, isFetching, isError, error, refetch } = useDevices(
    {
      page,
      limit: PAGE_SIZE,
      status: 'ASSIGNED',
      ...(!isUserMode && orgId ? { orgId } : {}),
      ...(debouncedSearch ? { search: debouncedSearch } : {}),
      ...(placeFilter !== 'ALL' ? { placeId: placeFilter } : {}),
      ...(equipmentType !== 'ALL' ? { placeType: equipmentType } : {}),
    },
    queryEnabled,
    { keepPrevious: true }
  );

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;
  const hasFilters = Boolean(search.trim()) || placeFilter !== 'ALL' || equipmentType !== 'ALL';

  const resetFilters = () => {
    setSearch('');
    setPlaceFilter('ALL');
    setEquipmentType('ALL');
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <SearchInput
              value={search}
              onChange={(v) => {
                setSearch(v);
                setPage(1);
              }}
              placeholder="Search by serial or device name..."
              className="w-full sm:max-w-xs"
            />
            <FilterDropdown
              value={placeFilter}
              onChange={(v) => {
                setPlaceFilter(v);
                setPage(1);
              }}
              allLabel="All Locations"
              options={places.map((p) => ({ label: p.name, value: p.id }))}
              className="w-full sm:w-52"
            />
            <FilterDropdown
              value={equipmentType}
              onChange={(v) => {
                setEquipmentType(v as EquipmentTypeFilter);
                setPage(1);
              }}
              allLabel="All Types"
              options={[
                { label: 'Lift', value: 'LIFT' },
                { label: 'Escalator', value: 'ESCALATOR' },
              ]}
              className="w-full sm:w-44"
            />
          </div>

          <div className="flex items-center gap-2">
            {hasFilters && (
              <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Filters
              </Button>
            )}
            <Button
              type="button"
              variant="default"
              size="sm"
              disabled={isFetching}
              onClick={() => void refetch()}
            >
              <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-5">
          <LoadingSkeleton rows={6} />
        </div>
      ) : isError ? (
        <ErrorState
          message={getDeviceErrorMessage(error, 'Unable to load live cameras.')}
          onRetry={() => void refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          title={hasFilters ? 'No cameras match your filters' : 'No assigned cameras found'}
        />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((device) => {
              const title = device.name || device.serialNo;
              const place = device.currentAssignment?.place;
              return (
                <div
                  key={device.id}
                  className="flex flex-col overflow-hidden rounded-[12px] border border-[#E2E8F0] bg-white shadow-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#E2E8F0] px-3 py-2.5">
                    <div className="min-w-0 w-full space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            navigate(
                              isUserMode
                                ? ROUTES.USER.CAMERA_DETAILS(device.id)
                                : ROUTES.ADMIN.CAMERA_DETAILS(device.id)
                            )
                          }
                          title={title}
                          className="truncate text-sm font-bold text-slate-900 hover:text-[#123B32] hover:underline cursor-pointer"
                        >
                          {title}
                        </button>
                        <span
                          className={`inline-flex shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${
                            DEVICE_STATUS_BADGE_CLASSES[device.status]
                          }`}
                        >
                          {DEVICE_STATUS_LABELS[device.status]}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <span className="truncate font-mono text-xs font-semibold text-slate-600">
                          {device.serialNo}
                        </span>
                        {place && <AlertLocationCell name={place.name} type={place.type} />}
                      </div>
                    </div>
                  </div>

                  <div className="p-2 bg-[#F8FAFC]">
                    <LiveStreamCard
                      streamUrl={device.streamUrl}
                      deviceLabel={title}
                      headerTitle={title}
                      headerSubtitle={
                        <span className="font-mono">{device.serialNo}</span>
                      }
                      compact
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="overflow-hidden rounded-[12px] border border-[#E2E8F0] bg-white">
            <Pagination
              page={data?.page ?? page}
              totalPages={totalPages}
              total={total}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </div>
        </div>
      )}
    </div>
  );
}
