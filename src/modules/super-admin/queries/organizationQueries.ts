import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { organizationService } from '@/modules/super-admin/services/organizationService';
import type { ListQueryParams, Organization } from '@/modules/shared/types';

export const organizationKeys = {
  all: ['organizations'] as const,
  list: (params?: ListQueryParams) => ['organizations', 'list', params] as const,
  detail: (id: string) => ['organizations', 'detail', id] as const,
};

export function useOrganizations(params?: ListQueryParams) {
  return useQuery({
    queryKey: organizationKeys.list(params),
    queryFn: () => organizationService.list(params),
  });
}

export function useOrganization(id: string) {
  return useQuery({
    queryKey: organizationKeys.detail(id),
    queryFn: () => organizationService.getById(id),
    enabled: Boolean(id),
  });
}

export function useCreateOrganization() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Omit<Organization, 'id' | 'createdAt'>) =>
      organizationService.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: organizationKeys.all });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useUpdateOrganization() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<Organization> }) =>
      organizationService.update(id, payload),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: organizationKeys.all });
      qc.invalidateQueries({ queryKey: organizationKeys.detail(vars.id) });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useDeleteOrganization() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => organizationService.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: organizationKeys.all });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
