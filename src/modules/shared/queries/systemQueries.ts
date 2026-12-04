import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { systemService } from '@/modules/shared/services/systemService';
import type { ListQueryParams } from '@/modules/shared/types';

export function useNotifications() {
  return useQuery({
    queryKey: ['notifications'],
    queryFn: () => systemService.listNotifications(),
  });
}

export function useMarkNotificationRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => systemService.markNotificationRead(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => systemService.markAllNotificationsRead(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useAIIntegrationStatus() {
  return useQuery({
    queryKey: ['system', 'ai-integration'],
    queryFn: () => systemService.listAIIntegrationStatus(),
  });
}

export function useAuditLogs(params?: ListQueryParams) {
  return useQuery({
    queryKey: ['system', 'audit-logs', params],
    queryFn: () => systemService.listAuditLogs(params),
  });
}
