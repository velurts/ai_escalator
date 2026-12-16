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
import { LoadingSkeleton } from '@/modules/shared/components/common/LoadingSkeleton';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { SearchInput } from '@/modules/shared/components/common/SearchInput';
import { SuccessDialog } from '@/modules/shared/components/common/SuccessDialog';
import { ROUTES } from '@/config/routes';
import { useDebounce } from '@/modules/shared/hooks/useDebounce';
import {
  useAssignDevice,
  useCreateDevice,
  useDevice,
  useDevices,
  useReassignDevice,
  useReturnDevice,
  useReturnDevicesBulk,
  useUpdateDevice,
  useUpdateDeviceStatus,
} from '@/modules/shared/queries/deviceQueries';
import { getDeviceErrorMessage } from '@/modules/shared/services/deviceService';
import {
  useOrganization,
  useOrganizations,
} from '@/modules/super-admin/queries/organizationQueries';
import type {
  Device,
  DeviceStatus,
  UpdateDevicePayload,
} from '@/modules/shared/types';
import { normalizeApiError } from '@/modules/shared/utils/errorHandler';
import { formatRelativeTime } from '@/modules/shared/utils/formatters';

const SERIAL_REGEX = /^[A-Za-z0-9._-]+$/;
const ALLOWED_PROTOCOLS = new Set(['http:', 'https:', 'rtsp:', 'rtsps:', 'rtmp:', 'rtmps:']);

function isValidStreamUrl(value: string): boolean {
  if (!value.trim()) return true;
  try {
    const parsed = new URL(value.trim());
    return ALLOWED_PROTOCOLS.has(parsed.protocol);
  } catch {
    return false;
  }
}

const serialSchema = z
  .string()
  .trim()
  .min(3, 'Serial number must be between 3 and 64 characters')
  .max(64, 'Serial number must be between 3 and 64 characters')
  .refine((v) => !/[\s/+#]/.test(v), {
    message: 'Serial number cannot contain whitespace or the characters /, +, or #',
  })
  .refine((v) => SERIAL_REGEX.test(v), {
    message: 'Serial number may contain only letters, numbers, ., _, and -',
  });

const createDeviceSchema = z.object({
  serialNo: serialSchema,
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

const editDeviceSchema = z.object({
  serialNo: serialSchema,
  name: z.string().trim().max(100, 'Device name must be at most 100 characters'),
  streamUrl: z
    .string()
    .trim()
    .max(500, 'streamUrl must be at most 500 characters')
    .refine(isValidStreamUrl, {
      message: 'streamUrl must be a valid http, https, rtsp, rtsps, rtmp, or rtmps URL',
    }),
  hasMic: z.boolean(),
});

type CreateDeviceValues = z.infer<typeof createDeviceSchema>;
type EditDeviceValues = z.infer<typeof editDeviceSchema>;

const ALLOWED_NEXT_STATUSES: Record<DeviceStatus, DeviceStatus[]> = {
  RETURNED: ['IN_STOCK', 'FAULTY', 'RETIRED'],
  IN_STOCK: ['FAULTY', 'RETIRED'],
  FAULTY: ['IN_STOCK', 'RETIRED'],
  ASSIGNED: [],
  RETIRED: [],
};

const STATUS_LABELS: Record<DeviceStatus, string> = {
  IN_STOCK: 'In Stock',
  ASSIGNED: 'Assigned',
  RETURNED: 'Returned',
  FAULTY: 'Faulty',
  RETIRED: 'Retired',
};

const STATUS_BADGE_CLASSES: Record<DeviceStatus, string> = {
  IN_STOCK: 'bg-sky-50 text-sky-700 border border-sky-200',
  ASSIGNED: 'bg-emerald-50 text-[#123B32] border border-emerald-200',
  RETURNED: 'bg-amber-50 text-amber-700 border border-amber-200',
  FAULTY: 'bg-red-50 text-red-700 border border-red-200',
  RETIRED: 'bg-slate-100 text-slate-500 border border-slate-200',
};

export function DeviceManagementView({
  isSuperAdmin,
  defaultOpenAdd = false,
  embedded = false,
}: {
  isSuperAdmin: boolean;
  defaultOpenAdd?: boolean;
  embedded?: boolean;
}) {
  const navigate = useNavigate();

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
  const [nextStatus, setNextStatus] = useState<DeviceStatus>('IN_STOCK');

  const [targetOrgId, setTargetOrgId] = useState('');
  const [targetPlaceId, setTargetPlaceId] = useState('');

  const [successInfo, setSuccessInfo] = useState<{ title: string; message: string } | null>(null);

  const { data: orgsData } = useOrganizations({ page: 1, pageSize: 100, status: 'all' });
  const orgs = orgsData?.items ?? [];
  const activeOrgs = orgs.filter((o) => o.status === 'Active');

  const filterOrgQuery = useOrganization(orgFilter !== 'ALL' ? orgFilter : '');
  const filterPlaces = (filterOrgQuery.data?.places ?? []).filter((p) => p.isActive);

  const { data, isLoading, isError, error, refetch } = useDevices({
    page,
    limit: 10,
    search: debouncedSearch,
    status: isSuperAdmin ? statusFilter : 'ASSIGNED',
    orgId: orgFilter === 'ALL' ? undefined : orgFilter,
    placeId: placeFilter === 'ALL' ? undefined : placeFilter,
  });

  const editingDeviceQuery = useDevice(editingDeviceId, isSuperAdmin && Boolean(editingDeviceId));

  const createDevice = useCreateDevice();
  const updateDevice = useUpdateDevice();
  const assignDevice = useAssignDevice();
  const reassignDevice = useReassignDevice();
  const returnDevice = useReturnDevice();
  const returnDevicesBulk = useReturnDevicesBulk();
  const updateDeviceStatus = useUpdateDeviceStatus();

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

  const editForm = useForm<EditDeviceValues>({
    resolver: zodResolver(editDeviceSchema),
    defaultValues: {
      serialNo: '',
      name: '',
      streamUrl: '',
      hasMic: false,
    },
  });

  const watchedCreateOrgId = useWatch({ control: createForm.control, name: 'orgId' });
  const createOrgQuery = useOrganization(createOpen && watchedCreateOrgId ? watchedCreateOrgId : '');
  const createActivePlaces = useMemo(
    () => (createOrgQuery.data?.places ?? []).filter((p) => p.isActive),
    [createOrgQuery.data?.places]
  );

  const targetOrgQuery = useOrganization(
    (assigningDevice || reassigningDevice) && targetOrgId ? targetOrgId : ''
  );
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
    editForm.reset({
      serialNo: device.serialNo,
      name: device.name ?? '',
      streamUrl: device.streamUrl ?? '',
      hasMic: device.hasMic,
    });
    setEditingDeviceId(device.id);
  };

  const openAssignModal = (device: Device) => {
    const initialOrgId = activeOrgs[0]?.id ?? '';
    setTargetOrgId(initialOrgId);
    setTargetPlaceId('');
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
    const allowed = ALLOWED_NEXT_STATUSES[device.status];
    if (allowed.length === 0) return;
    setNextStatus(allowed[0]);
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
        message: `"${created.serialNo}" has been created as ${STATUS_LABELS[created.status]}.`,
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

  const handleEditSubmit = async (values: EditDeviceValues) => {
    const loaded = editingDeviceQuery.data;
    if (!loaded || updateDevice.isPending) return;

    const payload: UpdateDevicePayload = {};
    if (values.serialNo.trim() !== loaded.serialNo) {
      payload.serialNo = values.serialNo.trim();
    }
    const nextName = values.name.trim() || null;
    if (nextName !== (loaded.name ?? null)) {
      payload.name = nextName;
    }
    const nextStream = values.streamUrl.trim() || null;
    if (nextStream !== (loaded.streamUrl ?? null)) {
      payload.streamUrl = nextStream;
    }
    if (values.hasMic !== loaded.hasMic) {
      payload.hasMic = values.hasMic;
    }

    if (Object.keys(payload).length === 0) {
      toast.info('No changes to save.');
      return;
    }

    try {
      await updateDevice.mutateAsync({ id: loaded.id, payload });
      setEditingDeviceId('');
      setSuccessInfo({
        title: 'Device Updated',
        message: `"${values.serialNo.trim()}" has been updated successfully.`,
      });
    } catch (err) {
      const msg = getDeviceErrorMessage(err, 'Unable to update device.');
      if (msg.toLowerCase().includes('serial')) {
        editForm.setError('serialNo', { message: msg });
      }
      toast.error(msg);
    }
  };

  const handleAssignConfirm = async () => {
    if (!assigningDevice || !targetPlaceId || assignDevice.isPending) return;
    try {
      await assignDevice.mutateAsync({ id: assigningDevice.id, placeId: targetPlaceId });
      const serial = assigningDevice.serialNo;
      setAssigningDevice(null);
      setSuccessInfo({
        title: 'Device Assigned',
        message: `"${serial}" has been assigned successfully.`,
      });
    } catch (err) {
      toast.error(getDeviceErrorMessage(err, 'Unable to assign device.'));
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
        message: `"${serial}" has been returned and user access has been cleared.`,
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
        message: `${result.returnedCount} device(s) returned successfully.`,
      });
    } catch (err) {
      setConfirmBulkOpen(false);
      toast.error(getDeviceErrorMessage(err, 'Unable to return selected devices.'));
    }
  };

  const handleStatusConfirm = async () => {
    if (!statusDevice || updateDeviceStatus.isPending) return;
    try {
      await updateDeviceStatus.mutateAsync({ id: statusDevice.id, status: nextStatus });
      const serial = statusDevice.serialNo;
      setStatusDevice(null);
      setSuccessInfo({
        title: 'Device Status Updated',
        message: `"${serial}" is now ${STATUS_LABELS[nextStatus]}.`,
      });
    } catch (err) {
      toast.error(getDeviceErrorMessage(err, 'Unable to update device status.'));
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
    isSuperAdmin ? ROUTES.SUPER_ADMIN.CAMERA_DETAILS(id) : ROUTES.ADMIN.CAMERA_DETAILS(id);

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
          <p className="font-mono text-xs font-semibold text-slate-900">{d.serialNo}</p>
          <p className="text-xs text-slate-500">{d.name || 'Unnamed device'}</p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (d) => (
        <span
          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
            STATUS_BADGE_CLASSES[d.status]
          }`}
        >
          {STATUS_LABELS[d.status]}
        </span>
      ),
    },
    {
      key: 'org',
      header: 'Organization',
      render: (d) => (
        <span className={`text-xs text-slate-700 ${d.status === 'RETIRED' ? 'opacity-55' : ''}`}>
          {d.currentAssignment?.org.name ?? '—'}
        </span>
      ),
    },
    {
      key: 'place',
      header: 'Location',
      render: (d) =>
        d.currentAssignment ? (
          <div className={d.status === 'RETIRED' ? 'opacity-55' : ''}>
            <p className="text-xs font-medium text-slate-900">{d.currentAssignment.place.name}</p>
            <p className="text-[11px] text-slate-500">{d.currentAssignment.place.type}</p>
          </div>
        ) : (
          <span className="text-xs text-slate-400">Unassigned</span>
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
        <span className="text-xs text-slate-500">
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
                {ALLOWED_NEXT_STATUSES[d.status].length > 0 && (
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

  const isEditingLocked =
    Boolean(editingDeviceQuery.data?.assignments?.length) ||
    Boolean(editingDeviceQuery.data?.currentAssignment);

  const isReassignOrgChanging =
    Boolean(reassigningDevice?.currentAssignment?.org.id) &&
    Boolean(targetOrgId) &&
    targetOrgId !== reassigningDevice?.currentAssignment?.org.id;

  return (
    <div className="space-y-5">
      {!embedded && (
        <PageHeader
          title="Device Management"
          description={
            isSuperAdmin
              ? 'Register cameras, manage assignments to locations, and track device lifecycle.'
              : 'View assigned cameras across your organizations.'
          }
          breadcrumbs={[
            {
              label: 'Dashboard',
              to: isSuperAdmin ? ROUTES.SUPER_ADMIN.DASHBOARD : ROUTES.ADMIN.DASHBOARD,
            },
            { label: 'Devices' },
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
          <span className="text-xs font-medium text-[#123B32]">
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
                { label: 'Returned', value: 'RETURNED' },
                { label: 'Faulty', value: 'FAULTY' },
                { label: 'Retired', value: 'RETIRED' },
              ]}
              className="w-36"
            />
          )}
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
          {orgFilter !== 'ALL' && (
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
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label>Serial Number (Hardware Device ID)</Label>
              <Input placeholder="e.g. CAM-001" {...createForm.register('serialNo')} />
              <p className="text-[11px] text-slate-500">
                Enter the exact hardware device ID printed/configured for the camera. It cannot be
                changed after the device has been assigned or has alerts or commands.
              </p>
              {createForm.formState.errors.serialNo && (
                <p className="text-xs text-red-600">
                  {createForm.formState.errors.serialNo.message}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Device Name (optional)</Label>
                <Input placeholder="e.g. Atrium Camera" {...createForm.register('name')} />
                {createForm.formState.errors.name && (
                  <p className="text-xs text-red-600">{createForm.formState.errors.name.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>Stream URL (optional)</Label>
                <Input
                  placeholder="rtsp://cam.example.com/live"
                  {...createForm.register('streamUrl')}
                />
                {createForm.formState.errors.streamUrl && (
                  <p className="text-xs text-red-600">
                    {createForm.formState.errors.streamUrl.message}
                  </p>
                )}
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                {...createForm.register('hasMic')}
                className="rounded border-slate-300"
              />
              <span>Device has built-in microphone</span>
            </label>

            <div className="space-y-3 rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] p-3">
              <div>
                <p className="text-xs font-semibold text-slate-700">
                  Assign to Location (optional)
                </p>
                <p className="text-[11px] text-slate-500">
                  Select a location to create this device as Assigned, or leave blank to create it
                  In Stock.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="text-xs">Organization</Label>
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
                <div className="space-y-1">
                  <Label className="text-xs">Location</Label>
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

      {/* Edit Device Modal (API 35) */}
      <Dialog
        open={Boolean(editingDeviceId)}
        onOpenChange={(open) => !open && setEditingDeviceId('')}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Device</DialogTitle>
          </DialogHeader>
          {editingDeviceQuery.isLoading ? (
            <LoadingSkeleton rows={4} />
          ) : (
            <form
              onSubmit={editForm.handleSubmit(handleEditSubmit)}
              autoComplete="off"
              className="space-y-3.5"
            >
              <div className="space-y-1.5">
                <Label>Serial Number</Label>
                <Input disabled={isEditingLocked} {...editForm.register('serialNo')} />
                {isEditingLocked && (
                  <p className="text-[11px] text-amber-700">
                    Serial number cannot be changed after the device has been assigned or has
                    alerts/commands.
                  </p>
                )}
                {editForm.formState.errors.serialNo && (
                  <p className="text-xs text-red-600">
                    {editForm.formState.errors.serialNo.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>Device Name</Label>
                <Input placeholder="Optional device name" {...editForm.register('name')} />
                {editForm.formState.errors.name && (
                  <p className="text-xs text-red-600">{editForm.formState.errors.name.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>Stream URL</Label>
                <Input
                  placeholder="rtsp://cam.example.com/live"
                  {...editForm.register('streamUrl')}
                />
                {editForm.formState.errors.streamUrl && (
                  <p className="text-xs text-red-600">
                    {editForm.formState.errors.streamUrl.message}
                  </p>
                )}
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  {...editForm.register('hasMic')}
                  className="rounded border-slate-300"
                />
                <span>Device has built-in microphone</span>
              </label>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setEditingDeviceId('')}>
                  Cancel
                </Button>
                <Button type="submit" disabled={updateDevice.isPending}>
                  {updateDevice.isPending ? 'Saving...' : 'Save Changes'}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Assign Device Modal (API 36) */}
      <Dialog
        open={Boolean(assigningDevice)}
        onOpenChange={(open) => !open && setAssigningDevice(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Assign Device · {assigningDevice?.serialNo}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3.5">
            <div className="space-y-1.5">
              <Label>Organization</Label>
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
            <div className="space-y-1.5">
              <Label>Location (Active)</Label>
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
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssigningDevice(null)}>
              Cancel
            </Button>
            <Button
              onClick={handleAssignConfirm}
              disabled={!targetPlaceId || assignDevice.isPending}
            >
              {assignDevice.isPending ? 'Assigning...' : 'Assign Device'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reassign Device Modal (API 37) */}
      <Dialog
        open={Boolean(reassigningDevice)}
        onOpenChange={(open) => !open && setReassigningDevice(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reassign Device · {reassigningDevice?.serialNo}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3.5">
            {reassigningDevice?.currentAssignment && (
              <div className="rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-xs text-slate-600">
                Current: <strong>{reassigningDevice.currentAssignment.org.name}</strong> ·{' '}
                {reassigningDevice.currentAssignment.place.name} (
                {reassigningDevice.currentAssignment.place.type})
              </div>
            )}
            <div className="space-y-1.5">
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
            <div className="space-y-1.5">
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
            {isReassignOrgChanging && (
              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-[8px] px-2.5 py-1.5">
                User access to this device will be cleared.
              </p>
            )}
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
          <div className="space-y-3">
            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-[8px] px-2.5 py-1.5">
              Returning this device marks it as Returned and removes user access to it.
            </p>
            <div className="space-y-1.5">
              <Label>Return Reason (optional, max 500 chars)</Label>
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
          <div className="space-y-3">
            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-[8px] px-2.5 py-1.5">
              This is an all-or-nothing batch return. Users will lose access to all returned
              devices.
            </p>
            <div className="space-y-1.5">
              <Label>Shared Return Reason (optional, max 500 chars)</Label>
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

      {/* Change Status Modal (API 40) */}
      <Dialog open={Boolean(statusDevice)} onOpenChange={(open) => !open && setStatusDevice(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Change Device Status · {statusDevice?.serialNo}</DialogTitle>
          </DialogHeader>
          {statusDevice && (
            <div className="space-y-3">
              <p className="text-xs text-slate-600">
                Current status: <strong>{STATUS_LABELS[statusDevice.status]}</strong>
              </p>
              <div className="space-y-1.5">
                <Label>Next Status</Label>
                <Select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value as DeviceStatus)}
                  options={ALLOWED_NEXT_STATUSES[statusDevice.status].map((s) => ({
                    label: STATUS_LABELS[s],
                    value: s,
                  }))}
                />
              </div>
              {nextStatus === 'RETIRED' && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-[8px] px-2.5 py-1.5">
                  Retiring a device is final and cannot be reversed.
                </p>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setStatusDevice(null)}>
              Cancel
            </Button>
            <Button onClick={handleStatusConfirm} disabled={updateDeviceStatus.isPending}>
              {updateDeviceStatus.isPending ? 'Updating...' : 'Update Status'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <SuccessDialog
        open={Boolean(successInfo)}
        onOpenChange={(open) => !open && setSuccessInfo(null)}
        title={successInfo?.title}
        message={successInfo?.message ?? ''}
      />
    </div>
  );
}
