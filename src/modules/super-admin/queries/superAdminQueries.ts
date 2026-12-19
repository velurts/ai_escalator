import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  superAdminService,
  type CreateSuperAdminPayload,
  type SuperAdminListParams,
  type UpdateSuperAdminPayload,
} from '@/modules/super-admin/services/superAdminService';

export const superAdminKeys = {
  all: ['super-admins'] as const,
  list: (params?: SuperAdminListParams) => ['super-admins', 'list', params] as const,
  detail: (id: string) => ['super-admins', 'detail', id] as const,
};

export function useSuperAdmins(params?: SuperAdminListParams) {
  return useQuery({
    queryKey: superAdminKeys.list(params),
    queryFn: () => superAdminService.getSuperAdmins(params),
  });
}

export function useSuperAdmin(id: string) {
  return useQuery({
    queryKey: superAdminKeys.detail(id),
    queryFn: () => superAdminService.getSuperAdminById(id),
    enabled: Boolean(id),
  });
}

export function useCreateSuperAdmin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateSuperAdminPayload) =>
      superAdminService.createSuperAdmin(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: superAdminKeys.all });
    },
  });
}

export function useUpdateSuperAdmin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateSuperAdminPayload }) =>
      superAdminService.updateSuperAdmin(id, payload),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: superAdminKeys.all });
      qc.invalidateQueries({ queryKey: superAdminKeys.detail(vars.id) });
    },
  });
}

export function useDeleteSuperAdmin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => superAdminService.deleteSuperAdmin(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: superAdminKeys.all });
    },
  });
}

export function useUpdateSuperAdminStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      superAdminService.updateSuperAdminStatus(id, { isActive }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: superAdminKeys.all });
      qc.invalidateQueries({ queryKey: superAdminKeys.detail(vars.id) });
    },
  });
}
