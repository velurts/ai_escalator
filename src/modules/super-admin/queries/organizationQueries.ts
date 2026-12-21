import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  organizationService,
  type CreateOrganizationPayload,
  type UpdateOrganizationPayload,
} from '@/modules/super-admin/services/organizationService';
import type { ListQueryParams } from '@/modules/shared/types';

export const organizationKeys = {
  all: ['organizations'] as const,
  list: (params?: ListQueryParams) => ['organizations', 'list', params] as const,
  listAll: (params?: Omit<ListQueryParams, 'page' | 'pageSize'>) =>
    ['organizations', 'list-all', params] as const,
  detail: (id: string) => ['organizations', 'detail', id] as const,
};

export function useOrganizations(params?: ListQueryParams, enabled = true) {
  return useQuery({
    queryKey: organizationKeys.list(params),
    queryFn: () => organizationService.list(params),
    enabled,
  });
}

export function useAllOrganizations(
  params?: Omit<ListQueryParams, 'page' | 'pageSize'>,
  enabled = true
) {
  return useQuery({
    queryKey: organizationKeys.listAll(params),
    queryFn: () => organizationService.listAll(params),
    enabled,
  });
}

export function useOrganization(id: string, enabled = true) {
  return useQuery({
    queryKey: organizationKeys.detail(id),
    queryFn: () => organizationService.getById(id),
    enabled: enabled && Boolean(id),
  });
}

export function useCreateOrganization() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateOrganizationPayload) => organizationService.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: organizationKeys.all });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useUpdateOrganization() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateOrganizationPayload }) =>
      organizationService.update(id, payload),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: organizationKeys.all });
      qc.invalidateQueries({ queryKey: organizationKeys.detail(vars.id) });
      qc.invalidateQueries({ queryKey: ['places'] });
      qc.invalidateQueries({ queryKey: ['users'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useDeleteOrganization() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => organizationService.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: organizationKeys.all });
      qc.invalidateQueries({ queryKey: ['places'] });
      qc.invalidateQueries({ queryKey: ['admins'] });
      qc.invalidateQueries({ queryKey: ['users'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useUpdateOrganizationStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      organizationService.updateStatus(id, isActive),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: organizationKeys.all });
      qc.invalidateQueries({ queryKey: organizationKeys.detail(vars.id) });
      qc.invalidateQueries({ queryKey: ['places'] });
      qc.invalidateQueries({ queryKey: ['users'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
