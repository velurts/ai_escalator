import { useState } from 'react';
import { Edit, Eye, GitBranch, Mic, MicOff, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/modules/shared/components/ui/button';
import { DataTable, type ColumnDef } from '@/modules/shared/components/common/DataTable';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { SearchInput } from '@/modules/shared/components/common/SearchInput';
import { SuccessDialog } from '@/modules/shared/components/common/SuccessDialog';
import { ROUTES } from '@/config/routes';
import { useDebounce } from '@/modules/shared/hooks/useDebounce';
import { useDevices } from '@/modules/shared/queries/deviceQueries';
import { getDeviceErrorMessage } from '@/modules/shared/services/deviceService';
import { useAllOrganizations } from '@/modules/super-admin/queries/organizationQueries';
import type { Device } from '@/modules/shared/types';
import { formatDateTime, formatRelativeTime } from '@/modules/shared/utils/formatters';
import { DeviceActionModals } from './DeviceActionModals';
import { DEVICE_STATUS_BADGE_CLASSES, DEVICE_STATUS_LABELS } from './deviceConstants';

export function ReturnedDevicesPage() {
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [page, setPage] = useState(1);

  const [editingDeviceId, setEditingDeviceId] = useState('');
  const [assigningDevice, setAssigningDevice] = useState<Device | null>(null);
  const [statusDevice, setStatusDevice] = useState<Device | null>(null);
  const [successInfo, setSuccessInfo] = useState<{ title: string; message: string } | null>(null);

  const { data: orgs = [] } = useAllOrganizations({ status: 'all' });
  const activeOrgs = orgs.filter((o) => o.status === 'Active');

  const { data, isLoading, isError, error, refetch } = useDevices({
    page,
    limit: 10,
    search: debouncedSearch,
    status: 'RETURNED',
  });

  const openDetails = (id: string) =>
    navigate(ROUTES.SUPER_ADMIN.CAMERA_DETAILS(id), { state: { from: 'returned-devices' } });

  const columns: ColumnDef<Device>[] = [
    {
      key: 'serialNo',
      header: 'Device',
      render: (d) => (
        <div>
          <p className="font-mono text-[15px] font-semibold text-slate-900">{d.serialNo}</p>
          <p className="text-[13px] text-slate-600">{d.name || 'Unnamed device'}</p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (d) => (
        <span
          className={`inline-flex rounded-full px-2.5 py-0.5 text-[13px] font-medium ${
            DEVICE_STATUS_BADGE_CLASSES[d.status]
          }`}
        >
          {DEVICE_STATUS_LABELS[d.status]}
        </span>
      ),
    },
    {
      key: 'previousLocation',
      header: 'Previous Location',
      render: (d) =>
        d.lastAssignment ? (
          <div>
            <p className="text-[15px] font-medium text-slate-900">{d.lastAssignment.org.name}</p>
            <p className="text-[13px] font-medium text-slate-600">
              {d.lastAssignment.place.name} ({d.lastAssignment.place.type})
            </p>
          </div>
        ) : (
          <span className="text-[14px] text-slate-500">—</span>
        ),
    },
    {
      key: 'returnReason',
      header: 'Return Reason',
      render: (d) => (
        <span className="text-[14px] text-slate-600 line-clamp-2 max-w-[240px]">
          {d.lastAssignment?.returnReason || '—'}
        </span>
      ),
    },
    {
      key: 'returnedAt',
      header: 'Returned',
      render: (d) =>
        d.lastAssignment?.returnedAt ? (
          <span
            className="text-[14px] text-slate-600"
            title={formatDateTime(d.lastAssignment.returnedAt)}
          >
            {formatRelativeTime(d.lastAssignment.returnedAt)}
          </span>
        ) : (
          <span className="text-[14px] text-slate-500">—</span>
        ),
    },
    {
      key: 'hasMic',
      header: 'Mic',
      render: (d) =>
        d.hasMic ? (
          <span title="Microphone enabled" className="text-[#123B32]">
            <Mic className="h-4 w-4" />
          </span>
        ) : (
          <span title="No microphone" className="text-slate-300">
            <MicOff className="h-4 w-4" />
          </span>
        ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (d) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <Button
            variant="ghost"
            size="icon"
            title="Reassign to location"
            onClick={() => setAssigningDevice(d)}
          >
            <GitBranch className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            title="Change status"
            onClick={() => setStatusDevice(d)}
          >
            <RefreshCw className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            title="Edit device"
            onClick={() => setEditingDeviceId(d.id)}
          >
            <Edit className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            title="View details"
            onClick={() => openDetails(d.id)}
          >
            <Eye className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Returned Devices"
        breadcrumbs={[
          { label: 'Dashboard', to: ROUTES.SUPER_ADMIN.DASHBOARD },
          { label: 'Returned Devices' },
        ]}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search returned devices by serial number or name..."
          className="w-full sm:max-w-sm"
        />
      </div>

      <DataTable
        data={data?.items ?? []}
        columns={columns}
        keyExtractor={(d) => d.id}
        isLoading={isLoading}
        isError={isError}
        errorMessage={getDeviceErrorMessage(error, 'Unable to load returned devices.')}
        onRetry={() => void refetch()}
        page={data?.page ?? page}
        pageSize={data?.pageSize ?? 10}
        total={data?.total ?? 0}
        totalPages={data?.totalPages ?? 1}
        onPageChange={setPage}
        onRowClick={(d) => openDetails(d.id)}
        emptyTitle={debouncedSearch ? 'No returned devices match your search' : 'No returned devices'}
      />

      <DeviceActionModals
        editingDeviceId={editingDeviceId}
        onCloseEdit={() => setEditingDeviceId('')}
        assigningDevice={assigningDevice}
        onCloseAssign={() => setAssigningDevice(null)}
        statusDevice={statusDevice}
        onCloseStatus={() => setStatusDevice(null)}
        activeOrgs={activeOrgs}
        onSuccess={(info) => setSuccessInfo(info)}
      />

      <SuccessDialog
        open={Boolean(successInfo)}
        onOpenChange={(open) => !open && setSuccessInfo(null)}
        title={successInfo?.title}
        message={successInfo?.message ?? ''}
      />
    </div>
  );
}
