import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { userService, type UserListParams } from '@/modules/shared/services/userService';
import type {
  CreateUserPayload,
  ListQueryParams,
  ResetUserPasswordPayload,
  UpdateUserAccessPayload,
  UpdateUserPayload,
  UpdateUserStatusPayload,
} from '@/modules/shared/types';

export const userKeys = {
  all: ['users'] as const,
  list: (params?: UserListParams | ListQueryParams) => ['users', 'list', params] as const,
  orgAll: (orgId: string) => ['users', 'org-all', orgId] as const,
  details: (id: string) => ['users', 'details', id] as const,
  access: (id: string) => ['users', 'access', id] as const,
};

export function useUsers(params?: UserListParams | ListQueryParams, enabled = true) {
  return useQuery({
    queryKey: userKeys.list(params),
    queryFn: () => userService.getUsers(params),
    enabled,
  });
}

export function useAllOrgUsers(orgId: string, enabled = true) {
  return useQuery({
    queryKey: userKeys.orgAll(orgId),
    queryFn: () => userService.getAllUsersByOrg(orgId),
    enabled: enabled && Boolean(orgId),
  });
}

export function useUser(id: string) {
  return useQuery({
    queryKey: userKeys.details(id),
    queryFn: () => userService.getUserById(id),
    enabled: Boolean(id),
  });
}

export function useUserAccess(id: string) {
  return useQuery({
    queryKey: userKeys.access(id),
    queryFn: () => userService.getUserAccess(id),
    enabled: Boolean(id),
  });
}

export function useCreateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateUserPayload) => userService.createUser(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: userKeys.all });
    },
  });
}

export function useUpdateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateUserPayload }) =>
      userService.updateUser(id, payload),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: userKeys.all });
      qc.invalidateQueries({ queryKey: userKeys.details(variables.id) });
    },
  });
}

export function useDeleteUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => userService.deleteUser(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: userKeys.all });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useUpdateUserStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateUserStatusPayload }) =>
      userService.updateUserStatus(id, payload),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: userKeys.all });
      qc.invalidateQueries({ queryKey: userKeys.details(variables.id) });
    },
  });
}

export function useResetUserPassword() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ResetUserPasswordPayload }) =>
      userService.resetUserPassword(id, payload),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: userKeys.details(variables.id) });
    },
  });
}

export function useUpdateUserAccess() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateUserAccessPayload }) =>
      userService.updateUserAccess(id, payload),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: userKeys.all });
      qc.invalidateQueries({ queryKey: userKeys.details(variables.id) });
      qc.invalidateQueries({ queryKey: userKeys.access(variables.id) });
    },
  });
}
