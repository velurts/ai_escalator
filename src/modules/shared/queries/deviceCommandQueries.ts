import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { COMMAND_FINAL_STATUSES } from '@/modules/shared/constants/alerts';
import { deviceCommandService } from '@/modules/shared/services/deviceCommandService';
import type { CommandType, DeviceCommandListParams } from '@/modules/shared/types';

export const deviceCommandKeys = {
  all: (deviceId: string) => ['device-commands', 'history', deviceId] as const,
  list: (deviceId: string, params?: DeviceCommandListParams) =>
    ['device-commands', 'history', deviceId, params] as const,
  poll: (deviceId: string, requestId: string) =>
    ['device-commands', 'poll', deviceId, requestId] as const,
};

export function useDeviceCommands(
  deviceId: string,
  params?: DeviceCommandListParams,
  enabled = true
) {
  return useQuery({
    queryKey: deviceCommandKeys.list(deviceId, params),
    queryFn: () => deviceCommandService.listDeviceCommands(deviceId, params),
    enabled: enabled && Boolean(deviceId),
    placeholderData: keepPreviousData,
  });
}

/**
 * Poll a single command every 2s until a final status arrives or `deadlineAt + 5s` passes.
 * Uses `gcTime: 0` so sensitive CAMERA_TEMP_URL results are dropped immediately when unmounted.
 */
export function useDeviceCommandPoll(
  deviceId: string,
  requestId: string,
  enabled = true
) {
  return useQuery({
    queryKey: deviceCommandKeys.poll(deviceId, requestId),
    queryFn: () => deviceCommandService.getDeviceCommand(deviceId, requestId),
    enabled: enabled && Boolean(deviceId) && Boolean(requestId),
    gcTime: 0,
    staleTime: 0,
    retry: false,
    refetchIntervalInBackground: false,
    refetchInterval: (query) => {
      const cmd = query.state.data;
      if (!cmd) return 2000;
      if (COMMAND_FINAL_STATUSES.has(cmd.status)) return false;
      if (cmd.deadlineAt) {
        const deadlineMs = new Date(cmd.deadlineAt).getTime();
        if (!Number.isNaN(deadlineMs) && Date.now() > deadlineMs + 5000) {
          return false;
        }
      }
      return 2000;
    },
  });
}

export function useCreateDeviceCommand() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ deviceId, command }: { deviceId: string; command: CommandType }) =>
      deviceCommandService.createDeviceCommand(deviceId, command),
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: deviceCommandKeys.all(vars.deviceId) });
    },
  });
}
