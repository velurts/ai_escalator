import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  adminService,
  type AdminListParams,
  type CreateAdminPayload,
  type UpdateAdminOrganizationsPayload,
  type UpdateAdminPayload,
} from '@/modules/super-admin/services/adminService';

export const adminKeys = {
  all: ['admins'] as const,
  list: (params?: AdminListParams) => ['admins', 'list', params] as const,
  detail: (id: string) => ['admins', 'detail', id] as const,
};

export function useAdmins(params?: AdminListParams) {
  return useQuery({
    queryKey: adminKeys.list(params),
    queryFn: () => adminService.getAdmins(params),
  });
}

export function useAdmin(id: string) {
  return useQuery({
    queryKey: adminKeys.detail(id),
    queryFn: () => adminService.getAdminById(id),
    enabled: Boolean(id),
  });
}

export function useCreateAdmin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateAdminPayload) => adminService.createAdmin(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: adminKeys.all });
    },
  });
}

export function useUpdateAdmin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateAdminPayload }) =>
      adminService.updateAdmin(id, payload),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: adminKeys.all });
      qc.invalidateQueries({ queryKey: adminKeys.detail(vars.id) });
    },
  });
}

export function useDeleteAdmin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => adminService.deleteAdmin(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: adminKeys.all });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useUpdateAdminOrganizations() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateAdminOrganizationsPayload }) =>
      adminService.updateAdminOrganizations(id, payload),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: adminKeys.all });
      qc.invalidateQueries({ queryKey: adminKeys.detail(vars.id) });
    },
  });
}

export function useUpdateAdminStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      adminService.updateAdminStatus(id, { isActive }),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: adminKeys.all });
      qc.invalidateQueries({ queryKey: adminKeys.detail(vars.id) });
    },
  });
}
