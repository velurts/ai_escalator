import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { deviceService } from '@/modules/shared/services/deviceService';
import type { HealthAnalyticsParams } from '@/modules/shared/types/deviceAnalytics';
import type {
  CreateDevicePayload,
  DeviceListParams,
  DeviceStatus,
  UpdateDevicePayload,
} from '@/modules/shared/types';

export const deviceKeys = {
  all: ['devices'] as const,
  list: (params?: DeviceListParams) => ['devices', 'list', params] as const,
  assignedAll: (orgId: string | number) => ['devices', 'assigned-all', String(orgId)] as const,
  detail: (id: string) => ['devices', 'detail', id] as const,
  healthAnalytics: (params?: HealthAnalyticsParams) =>
    ['devices', 'health-analytics', params ?? {}] as const,
};

interface UseDevicesOptions {
  refetchInterval?: number | false;
  keepPrevious?: boolean;
}

export function useDevices(
  params?: DeviceListParams,
  enabled = true,
  options?: UseDevicesOptions
) {
  return useQuery({
    queryKey: deviceKeys.list(params),
    queryFn: () => deviceService.getDevices(params),
    enabled,
    ...(options?.keepPrevious ? { placeholderData: keepPreviousData } : {}),
    ...(options?.refetchInterval !== undefined
      ? {
          refetchInterval: options.refetchInterval,
          refetchIntervalInBackground: false,
        }
      : {}),
  });
}

export function useAllAssignedDevices(orgId: string | number, enabled = true) {
  return useQuery({
    queryKey: deviceKeys.assignedAll(orgId),
    queryFn: () => deviceService.getAllAssignedDevices(orgId),
    enabled: enabled && Boolean(orgId),
  });
}

export function useDevice(id: string, enabled = true) {
  return useQuery({
    queryKey: deviceKeys.detail(id),
    queryFn: () => deviceService.getDeviceById(id),
    enabled: enabled && Boolean(id),
  });
}

export function useCreateDevice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateDevicePayload) => deviceService.createDevice(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: deviceKeys.all });
      qc.invalidateQueries({ queryKey: ['organizations'] });
    },
  });
}

export function useUpdateDevice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateDevicePayload }) =>
      deviceService.updateDevice(id, payload),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: deviceKeys.all });
      qc.invalidateQueries({ queryKey: deviceKeys.detail(vars.id) });
    },
  });
}

export function useAssignDevice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, placeId }: { id: string; placeId: number | string }) =>
      deviceService.assignDevice(id, placeId),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: deviceKeys.all });
      qc.invalidateQueries({ queryKey: deviceKeys.detail(vars.id) });
      qc.invalidateQueries({ queryKey: ['organizations'] });
    },
  });
}

export function useReassignDevice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, placeId }: { id: string; placeId: number | string }) =>
      deviceService.reassignDevice(id, placeId),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: deviceKeys.all });
      qc.invalidateQueries({ queryKey: deviceKeys.detail(vars.id) });
      qc.invalidateQueries({ queryKey: ['organizations'] });
    },
  });
}

export function useReturnDevice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string | null }) =>
      deviceService.returnDevice(id, reason),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: deviceKeys.all });
      qc.invalidateQueries({ queryKey: deviceKeys.detail(vars.id) });
      qc.invalidateQueries({ queryKey: ['organizations'] });
    },
  });
}

export function useReturnDevicesBulk() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      deviceIds,
      reason,
    }: {
      deviceIds: Array<number | string>;
      reason?: string | null;
    }) => deviceService.returnDevicesBulk(deviceIds, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: deviceKeys.all });
      qc.invalidateQueries({ queryKey: ['organizations'] });
    },
  });
}

export function useUpdateDeviceStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: DeviceStatus }) =>
      deviceService.updateDeviceStatus(id, status),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: deviceKeys.all });
      qc.invalidateQueries({ queryKey: deviceKeys.detail(vars.id) });
    },
  });
}

export function useDeviceHealthAnalytics(
  params?: HealthAnalyticsParams,
  enabled = true,
  refetchInterval?: number | false
) {
  return useQuery({
    queryKey: deviceKeys.healthAnalytics(params),
    queryFn: () => deviceService.getHealthAnalytics(params),
    enabled,
    placeholderData: keepPreviousData,
    ...(refetchInterval !== undefined
      ? { refetchInterval, refetchIntervalInBackground: false }
      : {}),
  });
}
