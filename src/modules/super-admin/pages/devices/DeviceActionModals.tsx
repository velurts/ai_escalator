import { useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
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
import { LoadingSkeleton } from '@/modules/shared/components/common/LoadingSkeleton';
import {
  useAssignDevice,
  useDevice,
  useUpdateDevice,
  useUpdateDeviceStatus,
} from '@/modules/shared/queries/deviceQueries';
import { getDeviceErrorMessage } from '@/modules/shared/services/deviceService';
import { useOrganization } from '@/modules/super-admin/queries/organizationQueries';
import type {
  Device,
  DeviceStatus,
  Organization,
  UpdateDevicePayload,
} from '@/modules/shared/types';
import {
  ALLOWED_NEXT_DEVICE_STATUSES,
  DEVICE_STATUS_LABELS,
  deviceSerialSchema,
  isValidStreamUrl,
} from './deviceConstants';

const editDeviceSchema = z.object({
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
});

type EditDeviceValues = z.infer<typeof editDeviceSchema>;

interface SuccessNotice {
  title: string;
  message: string;
}

function DeviceEditForm({
  device,
  onClose,
  onSuccess,
}: {
  device: Device;
  onClose: () => void;
  onSuccess: (info: SuccessNotice) => void;
}) {
  const updateDevice = useUpdateDevice();
  const isLocked = Boolean(device.assignments?.length) || Boolean(device.currentAssignment);

  const form = useForm<EditDeviceValues>({
    resolver: zodResolver(editDeviceSchema),
    defaultValues: {
      serialNo: device.serialNo,
      name: device.name ?? '',
      streamUrl: device.streamUrl ?? '',
      hasMic: device.hasMic,
    },
  });

  const handleSubmit = async (values: EditDeviceValues) => {
    if (updateDevice.isPending) return;

    const payload: UpdateDevicePayload = {};
    if (values.serialNo.trim() !== device.serialNo) {
      payload.serialNo = values.serialNo.trim();
    }
    const nextName = values.name.trim() || null;
    if (nextName !== (device.name ?? null)) {
      payload.name = nextName;
    }
    const nextStream = values.streamUrl.trim() || null;
    if (nextStream !== (device.streamUrl ?? null)) {
      payload.streamUrl = nextStream;
    }
    if (values.hasMic !== device.hasMic) {
      payload.hasMic = values.hasMic;
    }

    if (Object.keys(payload).length === 0) {
      toast.info('No changes to save.');
      return;
    }

    try {
      await updateDevice.mutateAsync({ id: device.id, payload });
      onClose();
      onSuccess({
        title: 'Device Updated',
        message: `"${values.serialNo.trim()}" has been updated successfully.`,
      });
    } catch (err) {
      const msg = getDeviceErrorMessage(err, 'Unable to update device.');
      if (msg.toLowerCase().includes('serial')) {
        form.setError('serialNo', { message: msg });
      }
      toast.error(msg);
    }
  };

  return (
    <form onSubmit={form.handleSubmit(handleSubmit)} autoComplete="off" className="space-y-5">
      <div className="space-y-1">
        <div className="space-y-2">
          <Label>Serial Number</Label>
          <Input disabled={isLocked} {...form.register('serialNo')} />
        </div>
        {isLocked && (
          <p className="text-[13px] font-medium text-amber-800">
            Serial number cannot be changed once the device has been assigned or has alerts or
            commands.
          </p>
        )}
        {form.formState.errors.serialNo && (
          <p className="text-[13px] font-medium text-red-600">{form.formState.errors.serialNo.message}</p>
        )}
      </div>

      <div className="space-y-1">
        <div className="space-y-2">
          <Label>Device Name</Label>
          <Input placeholder="Optional device name" {...form.register('name')} />
        </div>
        {form.formState.errors.name && (
          <p className="text-[13px] font-medium text-red-600">{form.formState.errors.name.message}</p>
        )}
      </div>

      <div className="space-y-1">
        <div className="space-y-2">
          <Label>Stream URL</Label>
          <Input placeholder="rtsp://cam.example.com/live" {...form.register('streamUrl')} />
        </div>
        {form.formState.errors.streamUrl && (
          <p className="text-[13px] font-medium text-red-600">{form.formState.errors.streamUrl.message}</p>
        )}
      </div>

      <label className="flex items-center gap-2.5 text-[14px] font-semibold text-slate-800 cursor-pointer">
        <input type="checkbox" {...form.register('hasMic')} className="h-4 w-4 rounded border-slate-300" />
        <span>Device has built-in microphone</span>
      </label>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={updateDevice.isPending}>
          {updateDevice.isPending ? 'Saving...' : 'Save Changes'}
        </Button>
      </DialogFooter>
    </form>
  );
}

function DeviceAssignForm({
  device,
  activeOrgs,
  onClose,
  onSuccess,
}: {
  device: Device;
  activeOrgs: Organization[];
  onClose: () => void;
  onSuccess: (info: SuccessNotice) => void;
}) {
  const [targetOrgId, setTargetOrgId] = useState(activeOrgs[0]?.id ?? '');
  const [targetPlaceId, setTargetPlaceId] = useState('');
  const assignDevice = useAssignDevice();

  const targetOrgQuery = useOrganization(targetOrgId);
  const activePlaces = useMemo(
    () => (targetOrgQuery.data?.places ?? []).filter((p) => p.isActive),
    [targetOrgQuery.data?.places]
  );

  const isReturned = device.status === 'RETURNED';

  const handleConfirm = async () => {
    if (!targetPlaceId || assignDevice.isPending) return;
    try {
      await assignDevice.mutateAsync({ id: device.id, placeId: targetPlaceId });
      onClose();
      onSuccess({
        title: isReturned ? 'Device Reassigned' : 'Device Assigned',
        message: isReturned
          ? `"${device.serialNo}" has been reassigned and moved to Device Management.`
          : `"${device.serialNo}" has been assigned successfully.`,
      });
    } catch (err) {
      toast.error(getDeviceErrorMessage(err, 'Unable to assign device.'));
    }
  };

  return (
    <>
      <div className="space-y-4">
        {isReturned && device.lastAssignment && (
          <div className="rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-[14px] font-medium text-slate-700">
            Previous: <strong>{device.lastAssignment.org.name}</strong> ·{' '}
            {device.lastAssignment.place.name} ({device.lastAssignment.place.type})
          </div>
        )}
        <div className="space-y-2">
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
        <div className="space-y-2">
          <Label>Location (Active)</Label>
          <Select
            value={targetPlaceId}
            disabled={!targetOrgId}
            onChange={(e) => setTargetPlaceId(e.target.value)}
            options={[
              { label: 'Select location', value: '' },
              ...activePlaces.map((p) => ({
                label: `${p.name} (${p.type})`,
                value: p.id,
              })),
            ]}
          />
        </div>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={handleConfirm} disabled={!targetPlaceId || assignDevice.isPending}>
          {assignDevice.isPending
            ? isReturned
              ? 'Reassigning...'
              : 'Assigning...'
            : isReturned
            ? 'Reassign Device'
            : 'Assign Device'}
        </Button>
      </DialogFooter>
    </>
  );
}

function DeviceStatusForm({
  device,
  onClose,
  onSuccess,
}: {
  device: Device;
  onClose: () => void;
  onSuccess: (info: SuccessNotice) => void;
}) {
  const allowed = ALLOWED_NEXT_DEVICE_STATUSES[device.status];
  const [nextStatus, setNextStatus] = useState<DeviceStatus>(allowed[0] ?? 'IN_STOCK');
  const updateDeviceStatus = useUpdateDeviceStatus();

  const handleConfirm = async () => {
    if (updateDeviceStatus.isPending) return;
    try {
      await updateDeviceStatus.mutateAsync({ id: device.id, status: nextStatus });
      onClose();
      onSuccess({
        title: 'Device Status Updated',
        message: `"${device.serialNo}" is now ${DEVICE_STATUS_LABELS[nextStatus]}.`,
      });
    } catch (err) {
      toast.error(getDeviceErrorMessage(err, 'Unable to update device status.'));
    }
  };

  return (
    <>
      <div className="space-y-4">
        <p className="text-[14px] font-medium text-slate-700">
          Current status: <strong>{DEVICE_STATUS_LABELS[device.status]}</strong>
        </p>
        <div className="space-y-2">
          <Label>Next Status</Label>
          <Select
            value={nextStatus}
            onChange={(e) => setNextStatus(e.target.value as DeviceStatus)}
            options={allowed.map((s) => ({
              label: DEVICE_STATUS_LABELS[s],
              value: s,
            }))}
          />
        </div>
        <div className="collapse-panel" data-open={nextStatus === 'RETIRED'}>
          <div className="collapse-panel-inner">
            <p className="text-[13px] font-medium text-red-700 bg-red-50 border border-red-200 rounded-[8px] px-3 py-2">
              Retiring a device is final and cannot be reversed.
            </p>
          </div>
        </div>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={handleConfirm} disabled={updateDeviceStatus.isPending}>
          {updateDeviceStatus.isPending ? 'Updating...' : 'Update Status'}
        </Button>
      </DialogFooter>
    </>
  );
}

interface DeviceActionModalsProps {
  editingDeviceId: string;
  onCloseEdit: () => void;
  assigningDevice: Device | null;
  onCloseAssign: () => void;
  statusDevice: Device | null;
  onCloseStatus: () => void;
  activeOrgs: Organization[];
  onSuccess: (info: SuccessNotice) => void;
}

export function DeviceActionModals({
  editingDeviceId,
  onCloseEdit,
  assigningDevice,
  onCloseAssign,
  statusDevice,
  onCloseStatus,
  activeOrgs,
  onSuccess,
}: DeviceActionModalsProps) {
  const editingDeviceQuery = useDevice(editingDeviceId, Boolean(editingDeviceId));

  return (
    <>
      <Dialog open={Boolean(editingDeviceId)} onOpenChange={(open) => !open && onCloseEdit()}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Device</DialogTitle>
          </DialogHeader>
          {editingDeviceQuery.isLoading || !editingDeviceQuery.data ? (
            <LoadingSkeleton rows={4} />
          ) : (
            <DeviceEditForm
              key={editingDeviceQuery.data.id}
              device={editingDeviceQuery.data}
              onClose={onCloseEdit}
              onSuccess={onSuccess}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(assigningDevice)} onOpenChange={(open) => !open && onCloseAssign()}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {assigningDevice?.status === 'RETURNED' ? 'Reassign Device' : 'Assign Device'} ·{' '}
              {assigningDevice?.serialNo}
            </DialogTitle>
          </DialogHeader>
          {assigningDevice && (
            <DeviceAssignForm
              key={assigningDevice.id}
              device={assigningDevice}
              activeOrgs={activeOrgs}
              onClose={onCloseAssign}
              onSuccess={onSuccess}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(statusDevice)} onOpenChange={(open) => !open && onCloseStatus()}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Change Device Status · {statusDevice?.serialNo}</DialogTitle>
          </DialogHeader>
          {statusDevice && (
            <DeviceStatusForm
              key={statusDevice.id}
              device={statusDevice}
              onClose={onCloseStatus}
              onSuccess={onSuccess}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
