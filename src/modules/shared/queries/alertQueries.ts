import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { env } from '@/config/env';
import { alertService } from '@/modules/shared/services/alertService';
import type { DailyEventCountParams } from '@/modules/shared/types/dailyEventCount';
import type { AlertListParams, AlertSummaryParams } from '@/modules/shared/types';

export const alertKeys = {
  all: ['alerts'] as const,
  list: (params?: AlertListParams) => ['alerts', 'list', params] as const,
  summary: (params?: AlertSummaryParams) => ['alerts', 'summary', params] as const,
  detail: (id: string) => ['alerts', 'detail', id] as const,
  dailyCounts: (params?: DailyEventCountParams) => ['alerts', 'daily-counts', params ?? {}] as const,
};

const POLL_INTERVAL =
  Number.isFinite(env.pollingIntervalMs) && env.pollingIntervalMs > 0
    ? env.pollingIntervalMs
    : 15000;

export function useAlerts(params?: AlertListParams, enabled = true) {
  return useQuery({
    queryKey: alertKeys.list(params),
    queryFn: () => alertService.listAlerts(params),
    enabled,
    placeholderData: keepPreviousData,
    refetchInterval: POLL_INTERVAL,
    refetchIntervalInBackground: false,
  });
}

export function useAlertSummary(params?: AlertSummaryParams, enabled = true) {
  return useQuery({
    queryKey: alertKeys.summary(params),
    queryFn: () => alertService.getAlertSummary(params),
    enabled,
    refetchInterval: POLL_INTERVAL,
    refetchIntervalInBackground: false,
  });
}

export function useAlert(id: string, enabled = true) {
  return useQuery({
    queryKey: alertKeys.detail(id),
    queryFn: () => alertService.getAlertById(id),
    enabled: enabled && Boolean(id),
  });
}

export function useDailyEventCounts(params?: DailyEventCountParams, enabled = true) {
  return useQuery({
    queryKey: alertKeys.dailyCounts(params),
    queryFn: () => alertService.getDailyEventCounts(params),
    enabled,
    placeholderData: keepPreviousData,
    refetchInterval: POLL_INTERVAL,
    refetchIntervalInBackground: false,
  });
}
