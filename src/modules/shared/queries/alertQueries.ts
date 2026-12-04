import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { env } from '@/config/env';
import { alertService, type UpdateAlertPayload } from '@/modules/shared/services/alertService';
import type { ListQueryParams } from '@/modules/shared/types';

export const alertKeys = {
  all: ['alerts'] as const,
  list: (params?: ListQueryParams) => ['alerts', 'list', params] as const,
};

export function useAlerts(params?: ListQueryParams) {
  return useQuery({
    queryKey: alertKeys.list(params),
    queryFn: () => alertService.list(params),
    refetchInterval: env.pollingIntervalMs,
  });
}

export function useUpdateAlert() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateAlertPayload }) =>
      alertService.updateStatus(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: alertKeys.all });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
