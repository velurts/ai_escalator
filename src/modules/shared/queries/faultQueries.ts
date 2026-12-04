import { useQuery } from '@tanstack/react-query';
import { faultService } from '@/modules/shared/services/faultService';
import type { ListQueryParams } from '@/modules/shared/types';

export const faultKeys = {
  all: ['faults'] as const,
  list: (params?: ListQueryParams) => ['faults', 'list', params] as const,
  detail: (id: string) => ['faults', 'detail', id] as const,
  history: (params?: ListQueryParams) => ['faults', 'history', params] as const,
};

export function useFaults(params?: ListQueryParams) {
  return useQuery({
    queryKey: faultKeys.list(params),
    queryFn: () => faultService.list(params),
  });
}

export function useFaultDetails(id: string) {
  return useQuery({
    queryKey: faultKeys.detail(id),
    queryFn: () => faultService.getById(id),
    enabled: Boolean(id),
  });
}

export function useDetectionHistory(params?: ListQueryParams) {
  return useQuery({
    queryKey: faultKeys.history(params),
    queryFn: () => faultService.listDetectionHistory(params),
  });
}
