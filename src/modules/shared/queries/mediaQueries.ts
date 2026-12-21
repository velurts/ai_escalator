import { useQuery } from '@tanstack/react-query';
import { mediaService } from '@/modules/shared/services/mediaService';
import type {
  MediaDeviceListParams,
  MediaFileListParams,
} from '@/modules/shared/types/media';

export const mediaQueryKeys = {
  all: ['media'] as const,
  devices: (params?: MediaDeviceListParams) => ['media', 'devices', params ?? {}] as const,
  files: (params: MediaFileListParams) => ['media', 'files', params] as const,
};

export function useMediaDevices(params?: MediaDeviceListParams, enabled = true) {
  return useQuery({
    queryKey: mediaQueryKeys.devices(params),
    queryFn: () => mediaService.listDevices(params),
    enabled,
    staleTime: 30_000,
  });
}

export function useMediaFiles(params: MediaFileListParams, enabled = true) {
  return useQuery({
    queryKey: mediaQueryKeys.files(params),
    queryFn: () => mediaService.listFiles(params),
    enabled: enabled && Boolean(params.deviceId),
    staleTime: 30_000,
  });
}
