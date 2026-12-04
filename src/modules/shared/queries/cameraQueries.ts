import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { env } from '@/config/env';
import { cameraService } from '@/modules/shared/services/cameraService';
import { monitoringService } from '@/modules/shared/services/monitoringService';
import type { Camera, ListQueryParams } from '@/modules/shared/types';

export const cameraKeys = {
  all: ['cameras'] as const,
  list: (params?: ListQueryParams) => ['cameras', 'list', params] as const,
  detail: (id: string) => ['cameras', 'detail', id] as const,
  history: (id: string) => ['cameras', 'history', id] as const,
  statuses: (params?: ListQueryParams) => ['cameras', 'statuses', params] as const,
  stream: (id: string) => ['cameras', 'stream', id] as const,
};

export function useCameras(params?: ListQueryParams) {
  return useQuery({
    queryKey: cameraKeys.list(params),
    queryFn: () => cameraService.list(params),
  });
}

export function useCamera(id: string) {
  return useQuery({
    queryKey: cameraKeys.detail(id),
    queryFn: () => cameraService.getById(id),
    enabled: Boolean(id),
  });
}

export function useCameraConnectionHistory(cameraId: string) {
  return useQuery({
    queryKey: cameraKeys.history(cameraId),
    queryFn: () => cameraService.getConnectionHistory(cameraId),
    enabled: Boolean(cameraId),
  });
}

export function useCameraStatus(params?: ListQueryParams, refetchIntervalMs?: number) {
  return useQuery({
    queryKey: cameraKeys.statuses(params),
    queryFn: () => monitoringService.getCameraStatuses(params),
    refetchInterval: refetchIntervalMs ?? env.pollingIntervalMs,
  });
}

export function useLiveStream(cameraId: string) {
  return useQuery({
    queryKey: cameraKeys.stream(cameraId),
    queryFn: () => monitoringService.getLiveStream(cameraId),
    enabled: Boolean(cameraId),
    staleTime: 10 * 1000,
  });
}

export function useCreateCamera() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Omit<Camera, 'id' | 'createdAt'>) => cameraService.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: cameraKeys.all });
      qc.invalidateQueries({ queryKey: ['sites'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useUpdateCamera() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<Camera> }) =>
      cameraService.update(id, payload),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: cameraKeys.all });
      qc.invalidateQueries({ queryKey: cameraKeys.detail(vars.id) });
      qc.invalidateQueries({ queryKey: ['sites'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useDeleteCamera() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => cameraService.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: cameraKeys.all });
      qc.invalidateQueries({ queryKey: ['sites'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
