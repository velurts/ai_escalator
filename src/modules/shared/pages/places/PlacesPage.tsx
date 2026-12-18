import { useState } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Building2, ExternalLink, MapPin, Wrench, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/modules/shared/components/ui/button';
import { DataTable, type ColumnDef } from '@/modules/shared/components/common/DataTable';
import { EquipmentBadge } from '@/modules/shared/components/common/EquipmentBadge';
import { ErrorState } from '@/modules/shared/components/common/ErrorState';
import { FilterDropdown } from '@/modules/shared/components/common/FilterDropdown';
import { LoadingSkeleton } from '@/modules/shared/components/common/LoadingSkeleton';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { SearchInput } from '@/modules/shared/components/common/SearchInput';
import { StatusBadge } from '@/modules/shared/components/common/StatusBadge';
import { ROUTES } from '@/config/routes';
import { useAuth } from '@/modules/shared/hooks/useAuth';
import { useDebounce } from '@/modules/shared/hooks/useDebounce';
import { usePlace, usePlaces } from '@/modules/shared/queries/placeQueries';
import { getPlaceErrorMessage } from '@/modules/shared/services/placeService';
import { useAllOrganizations } from '@/modules/super-admin/queries/organizationQueries';
import type { PlaceRecord } from '@/modules/shared/types';
import { formatDateTime } from '@/modules/shared/utils/formatters';

export function PlacesPage() {
  const navigate = useNavigate();
  const { isSuperAdmin } = useAuth();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [orgFilter, setOrgFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [selectedPlaceId, setSelectedPlaceId] = useState('');

  const { data: orgs = [] } = useAllOrganizations({ status: 'all' });

  const { data, isLoading, isError, error, refetch } = usePlaces({
    page,
    limit: 10,
    search: debouncedSearch,
    orgId: orgFilter === 'ALL' ? undefined : orgFilter,
    type: typeFilter === 'ALL' ? undefined : typeFilter,
    status: statusFilter === 'ALL' ? 'all' : statusFilter,
  });

  const detailQuery = usePlace(selectedPlaceId, Boolean(selectedPlaceId));

  const columns: ColumnDef<PlaceRecord>[] = [
    {
      key: 'name',
      header: 'Location',
      render: (p) => (
        <div className="min-w-[160px]">
          <p className="font-semibold text-slate-900">{p.name}</p>
          {p.address && <p className="text-xs text-slate-500 truncate max-w-[220px]">{p.address}</p>}
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      render: (p) => <EquipmentBadge equipmentType={p.type} />,
    },
    {
      key: 'org',
      header: 'Organization',
      render: (p) => (
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-medium text-slate-800">{p.org.name}</span>
          {!p.org.isActive && (
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">
              Inactive
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'city',
      header: 'City',
      render: (p) => <span className="text-xs text-slate-600">{p.city || '—'}</span>,
    },
    {
      key: 'status',
      header: 'Operational Status',
      render: (p) => <span className="text-xs font-medium text-slate-700">{p.status}</span>,
    },
    {
      key: 'maintenance',
      header: 'Maintenance',
      render: (p) =>
        p.underMaintenance ? (
          <div className="space-y-0.5">
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
              <Wrench className="h-3 w-3" />
              Under Maintenance
            </span>
            {p.maintenanceSince && (
              <p className="text-[11px] text-slate-500">
                Since {formatDateTime(p.maintenanceSince)}
              </p>
            )}
          </div>
        ) : (
          <span className="text-xs text-slate-400">Normal</span>
        ),
    },
    {
      key: 'activeDevices',
      header: 'Active Devices',
      render: (p) => <span className="text-xs font-semibold text-slate-800">{p.activeDevices}</span>,
    },
    {
      key: 'isActive',
      header: 'State',
      render: (p) => <StatusBadge status={p.isActive ? 'Active' : 'Inactive'} />,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Locations"
        breadcrumbs={[
          {
            label: 'Dashboard',
            to: isSuperAdmin ? ROUTES.SUPER_ADMIN.ORGANIZATIONS : ROUTES.ADMIN.DASHBOARD,
          },
          { label: 'Locations' },
        ]}
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search locations by name..."
          className="w-full lg:max-w-sm"
        />
        <div className="flex flex-wrap items-center gap-2">
          <FilterDropdown
            value={orgFilter}
            onChange={(v) => {
              setOrgFilter(v);
              setPage(1);
            }}
            allLabel="All Organizations"
            options={orgs.map((o) => ({ label: o.name, value: o.id }))}
            className="w-48"
          />
          <FilterDropdown
            value={typeFilter}
            onChange={(v) => {
              setTypeFilter(v);
              setPage(1);
            }}
            allLabel="All Types"
            options={[
              { label: 'Lift', value: 'LIFT' },
              { label: 'Escalator', value: 'ESCALATOR' },
            ]}
            className="w-36"
          />
          <FilterDropdown
            value={statusFilter}
            onChange={(v) => {
              setStatusFilter(v);
              setPage(1);
            }}
            allLabel="All States"
            options={[
              { label: 'Active', value: 'active' },
              { label: 'Inactive', value: 'inactive' },
            ]}
            className="w-36"
          />
        </div>
      </div>

      <DataTable
        data={data?.items ?? []}
        columns={columns}
        keyExtractor={(p) => p.id}
        isLoading={isLoading}
        isError={isError}
        errorMessage={getPlaceErrorMessage(error, 'Unable to load locations.')}
        onRetry={() => void refetch()}
        page={data?.page ?? page}
        pageSize={data?.pageSize ?? 10}
        total={data?.total ?? 0}
        totalPages={data?.totalPages ?? 1}
        onPageChange={setPage}
        onRowClick={(p) => setSelectedPlaceId(p.id)}
        emptyTitle={debouncedSearch ? 'No locations match your search' : 'No locations found'}
      />

      <DialogPrimitive.Root
        open={Boolean(selectedPlaceId)}
        onOpenChange={(open) => !open && setSelectedPlaceId('')}
      >
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] data-[state=open]:animate-overlay-in data-[state=closed]:animate-overlay-out" />
          <DialogPrimitive.Content className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-[#E2E8F0] bg-white p-6 shadow-2xl focus:outline-none data-[state=open]:animate-drawer-right-in data-[state=closed]:animate-drawer-right-out">
            <div className="flex items-start justify-between gap-3 border-b border-[#E2E8F0] pb-4">
              <div className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-[#123B32]" />
                <DialogPrimitive.Title className="text-base font-semibold text-slate-900">
                  Location Details
                </DialogPrimitive.Title>
              </div>
              <DialogPrimitive.Close
                className="rounded-[8px] p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                aria-label="Close drawer"
              >
                <X className="h-4 w-4" />
              </DialogPrimitive.Close>
            </div>

            <div className="mt-4 flex-1 overflow-y-auto space-y-4">
              {detailQuery.isLoading ? (
                <LoadingSkeleton rows={5} />
              ) : detailQuery.isError || !detailQuery.data ? (
                <ErrorState
                  message={getPlaceErrorMessage(
                    detailQuery.error,
                    'Unable to load location details.'
                  )}
                  onRetry={() => void detailQuery.refetch()}
                />
              ) : (
                <>
                  <div className="flex items-start justify-between gap-3 rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                    <div className="space-y-1">
                      <p className="text-base font-semibold text-slate-900">
                        {detailQuery.data.name}
                      </p>
                      <EquipmentBadge equipmentType={detailQuery.data.type} />
                    </div>
                    <StatusBadge status={detailQuery.data.isActive ? 'Active' : 'Inactive'} />
                  </div>

                  <div className="rounded-[10px] border border-[#E2E8F0] p-3.5 space-y-2 text-xs">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Organization
                    </p>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-medium text-slate-900">
                        <Building2 className="h-3.5 w-3.5 text-slate-400" />
                        {detailQuery.data.org.name}
                      </span>
                      <StatusBadge
                        status={detailQuery.data.org.isActive ? 'Active' : 'Inactive'}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="rounded-[8px] border border-[#E2E8F0] p-3">
                      <p className="text-slate-500">City</p>
                      <p className="mt-0.5 font-medium text-slate-900">
                        {detailQuery.data.city || '—'}
                      </p>
                    </div>
                    <div className="rounded-[8px] border border-[#E2E8F0] p-3">
                      <p className="text-slate-500">Active Devices</p>
                      <p className="mt-0.5 font-medium text-slate-900">
                        {detailQuery.data.activeDevices}
                      </p>
                    </div>
                    <div className="col-span-2 rounded-[8px] border border-[#E2E8F0] p-3">
                      <p className="text-slate-500">Address</p>
                      <p className="mt-0.5 font-medium text-slate-900">
                        {detailQuery.data.address || '—'}
                      </p>
                    </div>
                    <div className="rounded-[8px] border border-[#E2E8F0] p-3">
                      <p className="text-slate-500">Operational Status</p>
                      <p className="mt-0.5 font-medium text-slate-900">{detailQuery.data.status}</p>
                    </div>
                    <div className="rounded-[8px] border border-[#E2E8F0] p-3">
                      <p className="text-slate-500">Under Maintenance</p>
                      <p className="mt-0.5 font-medium text-slate-900">
                        {detailQuery.data.underMaintenance ? 'Yes' : 'No'}
                      </p>
                      {detailQuery.data.maintenanceSince && (
                        <p className="mt-0.5 text-[11px] text-amber-700">
                          Since {formatDateTime(detailQuery.data.maintenanceSince)}
                        </p>
                      )}
                    </div>
                    <div className="col-span-2 rounded-[8px] border border-[#E2E8F0] p-3">
                      <p className="text-slate-500">Last Updated</p>
                      <p className="mt-0.5 font-medium text-slate-900">
                        {formatDateTime(detailQuery.data.updatedAt)}
                      </p>
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="mt-4 flex items-center justify-end gap-2 border-t border-[#E2E8F0] pt-4">
              {isSuperAdmin && detailQuery.data && (
                <Button
                  type="button"
                  onClick={() => {
                    const orgId = detailQuery.data.orgId;
                    setSelectedPlaceId('');
                    navigate(`${ROUTES.SUPER_ADMIN.ORGANIZATIONS}?edit=${orgId}`);
                  }}
                >
                  <ExternalLink className="h-4 w-4" />
                  Manage in organization
                </Button>
              )}
              <Button type="button" variant="outline" onClick={() => setSelectedPlaceId('')}>
                Close
              </Button>
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </div>
  );
}
