import { useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowRightLeft,
  Camera as CameraIcon,
  Edit,
  Eye,
  GitBranch,
  Mic,
  MicOff,
  Plus,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/modules/shared/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/modules/shared/components/ui/dialog';
import { Input } from '@/modules/shared/components/ui/input';
import { Label } from '@/modules/shared/components/ui/label';
import { Select } from '@/modules/shared/components/ui/select';
import { Textarea } from '@/modules/shared/components/ui/textarea';
import { ConfirmDialog } from '@/modules/shared/components/common/ConfirmDialog';
import { DataTable, type ColumnDef } from '@/modules/shared/components/common/DataTable';
import { FilterDropdown } from '@/modules/shared/components/common/FilterDropdown';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { SearchInput } from '@/modules/shared/components/common/SearchInput';
import { SuccessDialog } from '@/modules/shared/components/common/SuccessDialog';
import { ROUTES } from '@/config/routes';
import { useDebounce } from '@/modules/shared/hooks/useDebounce';
import {
  useCreateDevice,
  useDevices,
  useReassignDevice,
  useReturnDevice,
  useReturnDevicesBulk,
} from '@/modules/shared/queries/deviceQueries';
import { useAllPlaces } from '@/modules/shared/queries/placeQueries';
import { getDeviceErrorMessage } from '@/modules/shared/services/deviceService';
import {
  useAllOrganizations,
  useOrganization,
} from '@/modules/super-admin/queries/organizationQueries';
import type { Device } from '@/modules/shared/types';
import { normalizeApiError } from '@/modules/shared/utils/errorHandler';
import { formatRelativeTime } from '@/modules/shared/utils/formatters';
import { DeviceActionModals } from './DeviceActionModals';
import {
  ALLOWED_NEXT_DEVICE_STATUSES,
  DEVICE_STATUS_BADGE_CLASSES,
  DEVICE_STATUS_LABELS,
  deviceSerialSchema,
  isValidStreamUrl,
} from './deviceConstants';

const createDeviceSchema = z.object({
  serialNo: deviceSerialSchema,
  name: z.string().trim().max(100, 'Device name must be at most 100 characters'),
  streamUrl: z
    .string()
    .trim()
    .max(500, 'streamUrl must be at most 500 characters')
    .refine(isValidStreamUrl, {
      message: 'streamUrl must be a valid http, https, rtsp, rtsps, rtmp, or rtmps URL',
    }),
  hasMic: z.boolean(),
  orgId: z.string(),
  placeId: z.string(),
});

type CreateDeviceValues = z.infer<typeof createDeviceSchema>;

export function DeviceManagementView({
  isSuperAdmin,
  isUserMode = false,
  defaultOpenAdd = false,
  embedded = false,
  fixedOrgId,
}: {
  isSuperAdmin: boolean;
  isUserMode?: boolean;
  defaultOpenAdd?: boolean;
  embedded?: boolean;
  fixedOrgId?: string;
}) {
  const navigate = useNavigate();
  const hasFixedOrg = Boolean(fixedOrgId);
  const hideOrg = hasFixedOrg || isUserMode;

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [statusFilter, setStatusFilter] = useState(isSuperAdmin ? 'all' : 'ASSIGNED');
  const [orgFilter, setOrgFilter] = useState('ALL');
  const [placeFilter, setPlaceFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkReturnOpen, setBulkReturnOpen] = useState(false);
  const [bulkReason, setBulkReason] = useState('');
  const [confirmBulkOpen, setConfirmBulkOpen] = useState(false);

  const [createOpen, setCreateOpen] = useState(defaultOpenAdd && isSuperAdmin);
  const [editingDeviceId, setEditingDeviceId] = useState('');
  const [assigningDevice, setAssigningDevice] = useState<Device | null>(null);
  const [reassigningDevice, setReassigningDevice] = useState<Device | null>(null);
  const [returningDevice, setReturningDevice] = useState<Device | null>(null);
  const [returnReason, setReturnReason] = useState('');
  const [statusDevice, setStatusDevice] = useState<Device | null>(null);

  const [targetOrgId, setTargetOrgId] = useState('');
  const [targetPlaceId, setTargetPlaceId] = useState('');

  const [successInfo, setSuccessInfo] = useState<{ title: string; message: string } | null>(null);

  const { data: orgs = [] } = useAllOrganizations({ status: 'all' }, !hideOrg);
  const activeOrgs = orgs.filter((o) => o.status === 'Active');

  const effectiveOrgId = isUserMode
    ? undefined
    : hasFixedOrg
    ? fixedOrgId
    : orgFilter === 'ALL'
    ? undefined
    : orgFilter;
  const filterOrgQuery = useOrganization(!isUserMode && effectiveOrgId ? effectiveOrgId : '');
  const { data: userPlaces = [] } = useAllPlaces({ status: 'active' }, isUserMode);
  const filterPlaces = isUserMode
    ? userPlaces
    : (filterOrgQuery.data?.places ?? []).filter((p) => p.isActive);

  const { data, isLoading, isError, error, refetch } = useDevices(
    {
      page,
      limit: 10,
      search: debouncedSearch,
      status: isSuperAdmin ? statusFilter : 'ASSIGNED',
      excludeStatus: isSuperAdmin ? 'RETURNED' : undefined,
      orgId: effectiveOrgId,
      placeId: placeFilter === 'ALL' ? undefined : placeFilter,
    },
    isUserMode || !hasFixedOrg || Boolean(effectiveOrgId)
  );

  const createDevice = useCreateDevice();
  const reassignDevice = useReassignDevice();
  const returnDevice = useReturnDevice();
  const returnDevicesBulk = useReturnDevicesBulk();

  const createForm = useForm<CreateDeviceValues>({
    resolver: zodResolver(createDeviceSchema),
    defaultValues: {
      serialNo: '',
      name: '',
      streamUrl: '',
      hasMic: false,
      orgId: '',
      placeId: '',
    },
  });

  const watchedCreateOrgId = useWatch({ control: createForm.control, name: 'orgId' });
  const createOrgQuery = useOrganization(createOpen && watchedCreateOrgId ? watchedCreateOrgId : '');
  const createActivePlaces = useMemo(
    () => (createOrgQuery.data?.places ?? []).filter((p) => p.isActive),
    [createOrgQuery.data?.places]
  );

  const targetOrgQuery = useOrganization(reassigningDevice && targetOrgId ? targetOrgId : '');
  const targetActivePlaces = useMemo(() => {
    const places = (targetOrgQuery.data?.places ?? []).filter((p) => p.isActive);
    if (reassigningDevice?.currentAssignment) {
      return places.filter((p) => p.id !== reassigningDevice.currentAssignment?.place.id);
    }
    return places;
  }, [targetOrgQuery.data?.places, reassigningDevice]);

  const openCreateModal = () => {
    createForm.reset({
      serialNo: '',
      name: '',
      streamUrl: '',
      hasMic: false,
      orgId: '',
      placeId: '',
    });
    setCreateOpen(true);
  };

  const openEditModal = (device: Device) => {
    setEditingDeviceId(device.id);
  };

  const openAssignModal = (device: Device) => {
    setAssigningDevice(device);
  };

  const openReassignModal = (device: Device) => {
    const initialOrgId = device.currentAssignment?.org.id ?? activeOrgs[0]?.id ?? '';
    setTargetOrgId(initialOrgId);
    setTargetPlaceId('');
    setReassigningDevice(device);
  };

  const openReturnModal = (device: Device) => {
    setReturnReason('');
    setReturningDevice(device);
  };

  const openStatusModal = (device: Device) => {
    if (ALLOWED_NEXT_DEVICE_STATUSES[device.status].length === 0) return;
    setStatusDevice(device);
  };

  const handleCreateSubmit = async (values: CreateDeviceValues) => {
    if (createDevice.isPending) return;
    try {
      const created = await createDevice.mutateAsync({
        serialNo: values.serialNo.trim(),
        name: values.name.trim() || null,
        streamUrl: values.streamUrl.trim() || null,
        hasMic: values.hasMic,
        ...(values.placeId
          ? { placeId: values.placeId, ...(values.orgId ? { orgId: values.orgId } : {}) }
          : {}),
      });
      setCreateOpen(false);
      createForm.reset();
      setSuccessInfo({
        title: 'Device Registered',
        message: `"${created.serialNo}" has been created as ${DEVICE_STATUS_LABELS[created.status]}.`,
      });
    } catch (err) {
      const normalized = normalizeApiError(err);
      const msg = getDeviceErrorMessage(err, 'Unable to create device.');
      if (normalized.status === 409 || msg.toLowerCase().includes('serial')) {
        createForm.setError('serialNo', { message: msg });
      }
      toast.error(msg);
    }
  };

  const handleReassignConfirm = async () => {
    if (!reassigningDevice || !targetPlaceId || reassignDevice.isPending) return;
    try {
      await reassignDevice.mutateAsync({ id: reassigningDevice.id, placeId: targetPlaceId });
      const serial = reassigningDevice.serialNo;
      setReassigningDevice(null);
      setSuccessInfo({
        title: 'Device Reassigned',
        message: `"${serial}" has been reassigned to the new location.`,
      });
    } catch (err) {
      toast.error(getDeviceErrorMessage(err, 'Unable to reassign device.'));
    }
  };

  const handleReturnConfirm = async () => {
    if (!returningDevice || returnDevice.isPending) return;
    if (returnReason.trim().length > 500) {
      toast.error('Return reason must be at most 500 characters.');
      return;
    }
    try {
      await returnDevice.mutateAsync({ id: returningDevice.id, reason: returnReason });
      const serial = returningDevice.serialNo;
      setReturningDevice(null);
      setSuccessInfo({
        title: 'Device Returned',
        message: `"${serial}" has been returned and moved to Returned Devices.`,
      });
    } catch (err) {
      toast.error(getDeviceErrorMessage(err, 'Unable to return device.'));
    }
  };

  const handleBulkReturnConfirm = async () => {
    if (selectedIds.length === 0 || returnDevicesBulk.isPending) return;
    try {
      const result = await returnDevicesBulk.mutateAsync({
        deviceIds: selectedIds,
        reason: bulkReason,
      });
      setConfirmBulkOpen(false);
      setBulkReturnOpen(false);
      setSelectedIds([]);
      setBulkReason('');
      setSuccessInfo({
        title: 'Devices Returned',
        message: `${result.returnedCount} device(s) returned and moved to Returned Devices.`,
      });
    } catch (err) {
      setConfirmBulkOpen(false);
      toast.error(getDeviceErrorMessage(err, 'Unable to return selected devices.'));
    }
  };

  const toggleSelectDevice = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 100) {
        toast.error('A maximum of 100 devices can be selected for bulk return.');
        return prev;
      }
      return [...prev, id];
    });
  };

  const detailsRoute = (id: string) =>
    isUserMode
      ? ROUTES.USER.CAMERA_DETAILS(id)
      : isSuperAdmin
      ? ROUTES.SUPER_ADMIN.CAMERA_DETAILS(id)
      : ROUTES.ADMIN.CAMERA_DETAILS(id);

  const columns: ColumnDef<Device>[] = [
    ...(isSuperAdmin
      ? [
          {
            key: 'select',
            header: '',
            render: (d: Device) =>
              d.status === 'ASSIGNED' ? (
                <div onClick={(e) => e.stopPropagation()}>
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(d.id)}
                    onChange={() => toggleSelectDevice(d.id)}
                    aria-label={`Select ${d.serialNo}`}
                    className="rounded border-slate-300 cursor-pointer"
                  />
                </div>
              ) : (
                <span className="inline-block w-3.5" />
              ),
          } satisfies ColumnDef<Device>,
        ]
      : []),
    {
      key: 'serialNo',
      header: 'Device',
      render: (d) => (
        <div className={d.status === 'RETIRED' ? 'opacity-55' : ''}>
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
    ...(!isUserMode
      ? [
          {
            key: 'org',
            header: 'Organization',
            render: (d: Device) => (
              <span
                className={`text-[15px] text-slate-700 ${d.status === 'RETIRED' ? 'opacity-55' : ''}`}
              >
                {d.currentAssignment?.org.name ?? '—'}
              </span>
            ),
          } satisfies ColumnDef<Device>,
        ]
      : []),
    {
      key: 'place',
      header: 'Location',
      render: (d) =>
        d.currentAssignment ? (
          <div className={d.status === 'RETIRED' ? 'opacity-55' : ''}>
            <p className="text-[15px] font-medium text-slate-900">{d.currentAssignment.place.name}</p>
            <p className="text-[13px] font-semibold text-slate-600">{d.currentAssignment.place.type}</p>
          </div>
        ) : (
          <span className="text-[14px] text-slate-500">Unassigned</span>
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
      key: 'lastSeenAt',
      header: 'Last Seen',
      render: (d) => (
        <span className="text-[14px] text-slate-600">
          {d.lastSeenAt ? formatRelativeTime(d.lastSeenAt) : 'Never'}
        </span>
      ),
    },
    ...(isSuperAdmin
      ? [
          {
            key: 'actions',
            header: 'Actions',
            render: (d: Device) => (
              <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                <Button
                  variant="ghost"
                  size="icon"
                  title="View details"
                  onClick={() => navigate(detailsRoute(d.id))}
                >
                  <Eye className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" title="Edit device" onClick={() => openEditModal(d)}>
                  <Edit className="h-4 w-4" />
                </Button>
                {d.status === 'IN_STOCK' && (
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Assign to location"
                    onClick={() => openAssignModal(d)}
                  >
                    <GitBranch className="h-4 w-4" />
                  </Button>
                )}
                {d.status === 'ASSIGNED' && (
                  <>
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Reassign location"
                      onClick={() => openReassignModal(d)}
                    >
                      <ArrowRightLeft className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Return device"
                      onClick={() => openReturnModal(d)}
                    >
                      <RotateCcw className="h-4 w-4" />
                    </Button>
                  </>
                )}
                {ALLOWED_NEXT_DEVICE_STATUSES[d.status].length > 0 && (
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Change status"
                    onClick={() => openStatusModal(d)}
                  >
                    <RefreshCw className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ),
          } satisfies ColumnDef<Device>,
        ]
      : []),
  ];

  const isReassignOrgChanging =
    Boolean(reassigningDevice?.currentAssignment?.org.id) &&
    Boolean(targetOrgId) &&
    targetOrgId !== reassigningDevice?.currentAssignment?.org.id;

  return (
    <div className="space-y-5">
      {!embedded && (
        <PageHeader
          title={isUserMode ? 'Camera View' : 'Device Management'}
          breadcrumbs={[
            {
              label: 'Dashboard',
              to: isUserMode
                ? ROUTES.USER.DASHBOARD
                : isSuperAdmin
                ? ROUTES.SUPER_ADMIN.DASHBOARD
                : ROUTES.ADMIN.DASHBOARD,
            },
            { label: isUserMode ? 'Camera View' : 'Devices' },
          ]}
          actions={
            isSuperAdmin ? (
              <Button onClick={openCreateModal}>
                <Plus className="h-4 w-4" />
                Add Device
              </Button>
            ) : undefined
          }
        />
      )}

      {isSuperAdmin && selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-emerald-200 bg-emerald-50 px-4 py-2.5">
          <span className="text-[14px] font-semibold text-[#123B32]">
            {selectedIds.length} assigned device(s) selected
          </span>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => setSelectedIds([])}>
              Clear Selection
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setBulkReason('');
                setBulkReturnOpen(true);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Return Selected ({selectedIds.length})
            </Button>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search by serial number or device name..."
          className="w-full lg:max-w-sm"
        />
        <div className="flex flex-wrap items-center gap-2">
          {isSuperAdmin && (
            <FilterDropdown
              value={statusFilter}
              onChange={(v) => {
                setStatusFilter(v === 'ALL' ? 'all' : v);
                setPage(1);
              }}
              allLabel="All Statuses"
              options={[
                { label: 'In Stock', value: 'IN_STOCK' },
                { label: 'Assigned', value: 'ASSIGNED' },
                { label: 'Faulty', value: 'FAULTY' },
                { label: 'Retired', value: 'RETIRED' },
              ]}
              className="w-36"
            />
          )}
          {!hideOrg && (
            <FilterDropdown
              value={orgFilter}
              onChange={(v) => {
                setOrgFilter(v);
                setPlaceFilter('ALL');
                setPage(1);
              }}
              allLabel="All Organizations"
              options={orgs.map((o) => ({ label: o.name, value: o.id }))}
              className="w-44"
            />
          )}
          {(isUserMode || Boolean(effectiveOrgId)) && (
            <FilterDropdown
              value={placeFilter}
              onChange={(v) => {
                setPlaceFilter(v);
                setPage(1);
              }}
              allLabel="All Locations"
              options={filterPlaces.map((p) => ({
                label: `${p.name} (${p.type})`,
                value: p.id,
              }))}
              className="w-48"
            />
          )}
        </div>
      </div>

      <DataTable
        data={data?.items ?? []}
        columns={columns}
        keyExtractor={(d) => d.id}
        isLoading={isLoading}
        isError={isError}
        errorMessage={getDeviceErrorMessage(error, 'Unable to load devices.')}
        onRetry={() => void refetch()}
        page={data?.page ?? page}
        pageSize={data?.pageSize ?? 10}
        total={data?.total ?? 0}
        totalPages={data?.totalPages ?? 1}
        onPageChange={setPage}
        onRowClick={(d) => navigate(detailsRoute(d.id))}
        emptyTitle={debouncedSearch ? 'No devices match your search' : 'No devices found'}
      />

      {/* Add Device Modal (API 34) */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CameraIcon className="h-4 w-4 text-[#123B32]" />
              Add Device
            </DialogTitle>
          </DialogHeader>
          <form
            onSubmit={createForm.handleSubmit(handleCreateSubmit)}
            autoComplete="off"
            className="space-y-5"
          >
            <div className="space-y-1">
              <div className="space-y-2">
                <Label required>Serial Number</Label>
                <Input placeholder="e.g. CAM-001" {...createForm.register('serialNo')} />
              </div>
              {createForm.formState.errors.serialNo && (
                <p className="text-[13px] font-medium text-red-600">
                  {createForm.formState.errors.serialNo.message}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <div className="space-y-2">
                  <Label>Device Name</Label>
                  <Input placeholder="e.g. Atrium Camera" {...createForm.register('name')} />
                </div>
                {createForm.formState.errors.name && (
                  <p className="text-[13px] font-medium text-red-600">{createForm.formState.errors.name.message}</p>
                )}
              </div>

              <div className="space-y-1">
                <div className="space-y-2">
                  <Label>Stream URL</Label>
                  <Input
                    placeholder="rtsp://cam.example.com/live"
                    {...createForm.register('streamUrl')}
                  />
                </div>
                {createForm.formState.errors.streamUrl && (
                  <p className="text-[13px] font-medium text-red-600">
                    {createForm.formState.errors.streamUrl.message}
                  </p>
                )}
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-[14px] font-semibold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                {...createForm.register('hasMic')}
                className="rounded border-slate-300"
              />
              <span>Device has built-in microphone</span>
            </label>

            <div className="space-y-4 rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-[15px] font-semibold text-slate-900">Assign to Location</p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label className="text-[14px]">Organization</Label>
                  <Select
                    options={[
                      { label: 'Do not assign (In Stock)', value: '' },
                      ...activeOrgs.map((o) => ({ label: o.name, value: o.id })),
                    ]}
                    {...createForm.register('orgId', {
                      onChange: () => createForm.setValue('placeId', ''),
                    })}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[14px]" required={Boolean(watchedCreateOrgId)}>Location</Label>
                  <Select
                    disabled={!watchedCreateOrgId}
                    options={[
                      {
                        label: watchedCreateOrgId
                          ? 'Select active location'
                          : 'Select organization first',
                        value: '',
                      },
                      ...createActivePlaces.map((p) => ({
                        label: `${p.name} (${p.type})`,
                        value: p.id,
                      })),
                    ]}
                    {...createForm.register('placeId')}
                  />
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createDevice.isPending}>
                {createDevice.isPending ? 'Saving...' : 'Create Device'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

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

      {/* Reassign Device Modal (API 37) */}
      <Dialog
        open={Boolean(reassigningDevice)}
        onOpenChange={(open) => !open && setReassigningDevice(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reassign Device · {reassigningDevice?.serialNo}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {reassigningDevice?.currentAssignment && (
              <div className="rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-[14px] font-medium text-slate-700">
                Current: <strong>{reassigningDevice.currentAssignment.org.name}</strong> ·{' '}
                {reassigningDevice.currentAssignment.place.name} (
                {reassigningDevice.currentAssignment.place.type})
              </div>
            )}
            <div className="space-y-2">
              <Label>Target Organization</Label>
              <Select
                value={targetOrgId}
                onChange={(e) => {
                  setTargetOrgId(e.target.value);
                  setTargetPlaceId('');
                }}
                options={[
                  { label: 'Select organization', value: '' },
                  ...activeOrgs.map((o) => ({ label: o.name, value: o.id })),
                ]}
              />
            </div>
            <div className="space-y-2">
              <Label>Target Location (Active)</Label>
              <Select
                value={targetPlaceId}
                disabled={!targetOrgId}
                onChange={(e) => setTargetPlaceId(e.target.value)}
                options={[
                  { label: 'Select location', value: '' },
                  ...targetActivePlaces.map((p) => ({
                    label: `${p.name} (${p.type})`,
                    value: p.id,
                  })),
                ]}
              />
            </div>
            <div className="collapse-panel" data-open={Boolean(isReassignOrgChanging)}>
              <div className="collapse-panel-inner">
                <p className="text-[13px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-[8px] px-3 py-2">
                  User access to this device will be cleared.
                </p>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReassigningDevice(null)}>
              Cancel
            </Button>
            <Button
              onClick={handleReassignConfirm}
              disabled={!targetPlaceId || reassignDevice.isPending}
            >
              {reassignDevice.isPending ? 'Reassigning...' : 'Reassign Device'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Single Return Modal (API 38) */}
      <Dialog
        open={Boolean(returningDevice)}
        onOpenChange={(open) => !open && setReturningDevice(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Return Device · {returningDevice?.serialNo}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-[13px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-[8px] px-3 py-2">
              Returning this device marks it as Returned and removes user access to it.
            </p>
            <div className="space-y-2">
              <Label>Return Reason</Label>
              <Textarea
                value={returnReason}
                onChange={(e) => setReturnReason(e.target.value)}
                maxLength={500}
                placeholder="e.g. Routine maintenance"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReturningDevice(null)}>
              Cancel
            </Button>
            <Button onClick={handleReturnConfirm} disabled={returnDevice.isPending}>
              {returnDevice.isPending ? 'Returning...' : 'Confirm Return'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bulk Return Modal (API 39) */}
      <Dialog open={bulkReturnOpen} onOpenChange={setBulkReturnOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Return Selected Devices ({selectedIds.length})</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-[13px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-[8px] px-3 py-2">
              This is an all-or-nothing batch return. Users will lose access to all returned
              devices.
            </p>
            <div className="space-y-2">
              <Label>Shared Return Reason</Label>
              <Textarea
                value={bulkReason}
                onChange={(e) => setBulkReason(e.target.value)}
                maxLength={500}
                placeholder="e.g. Batch recall"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBulkReturnOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => setConfirmBulkOpen(true)}>Continue</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmBulkOpen}
        onOpenChange={setConfirmBulkOpen}
        title="Confirm Bulk Device Return"
        description={`Return ${selectedIds.length} assigned device(s)? If any device fails validation, none will be returned.`}
        confirmLabel="Return Devices"
        variant="warning"
        isLoading={returnDevicesBulk.isPending}
        onConfirm={handleBulkReturnConfirm}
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
