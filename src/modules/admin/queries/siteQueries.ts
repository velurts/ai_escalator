import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { siteService } from '@/modules/admin/services/siteService';
import type { ListQueryParams, Site } from '@/modules/shared/types';

export const siteKeys = {
  all: ['sites'] as const,
  list: (params?: ListQueryParams) => ['sites', 'list', params] as const,
  detail: (id: string) => ['sites', 'detail', id] as const,
};

export function useSites(params?: ListQueryParams) {
  return useQuery({
    queryKey: siteKeys.list(params),
    queryFn: () => siteService.list(params),
  });
}

export function useSite(id: string) {
  return useQuery({
    queryKey: siteKeys.detail(id),
    queryFn: () => siteService.getById(id),
    enabled: Boolean(id),
  });
}

export function useCreateSite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Omit<Site, 'id' | 'createdAt' | 'cameraCount'>) =>
      siteService.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: siteKeys.all });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useUpdateSite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<Site> }) =>
      siteService.update(id, payload),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: siteKeys.all });
      qc.invalidateQueries({ queryKey: siteKeys.detail(vars.id) });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useDeleteSite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => siteService.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: siteKeys.all });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
