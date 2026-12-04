import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { userService } from '@/modules/shared/services/userService';
import type { ListQueryParams, User } from '@/modules/shared/types';

export const userKeys = {
  all: ['users'] as const,
  list: (params?: ListQueryParams) => ['users', 'list', params] as const,
  roles: ['roles'] as const,
};

export function useUsers(params?: ListQueryParams) {
  return useQuery({
    queryKey: userKeys.list(params),
    queryFn: () => userService.list(params),
  });
}

export function useRoles() {
  return useQuery({
    queryKey: userKeys.roles,
    queryFn: () => userService.listRoles(),
  });
}

export function useCreateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Omit<User, 'id' | 'createdAt'>) => userService.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: userKeys.all });
    },
  });
}

export function useUpdateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<User> }) =>
      userService.update(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: userKeys.all });
    },
  });
}

export function useDeleteUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => userService.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: userKeys.all });
    },
  });
}
