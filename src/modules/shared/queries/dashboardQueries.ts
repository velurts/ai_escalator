import { useQuery } from '@tanstack/react-query';
import { env } from '@/config/env';
import { analyticsService } from '@/modules/shared/services/analyticsService';
import type { ListQueryParams } from '@/modules/shared/types';

export function useDashboardStats(mode: 'admin' | 'user', organizationId?: string, assignedSiteIds?: string[]) {
  const adminQuery = useQuery({
    queryKey: ['dashboard', 'admin'],
    queryFn: () => analyticsService.getAdminDashboard(),
    enabled: mode === 'admin',
    refetchInterval: env.pollingIntervalMs,
  });

  const userQuery = useQuery({
    queryKey: ['dashboard', 'user', organizationId, assignedSiteIds],
    queryFn: () => analyticsService.getUserDashboard(organizationId, assignedSiteIds),
    enabled: mode === 'user',
    refetchInterval: env.pollingIntervalMs,
  });

  return mode === 'admin' ? adminQuery : userQuery;
}

export function useAdminDashboard() {
  return useQuery({
    queryKey: ['dashboard', 'admin'],
    queryFn: () => analyticsService.getAdminDashboard(),
    refetchInterval: env.pollingIntervalMs,
  });
}

export function useUserDashboard(organizationId?: string, assignedSiteIds?: string[]) {
  return useQuery({
    queryKey: ['dashboard', 'user', organizationId, assignedSiteIds],
    queryFn: () => analyticsService.getUserDashboard(organizationId, assignedSiteIds),
    refetchInterval: env.pollingIntervalMs,
  });
}

export function useCameraAnalytics(params?: ListQueryParams) {
  return useQuery({
    queryKey: ['analytics', 'cameras', params],
    queryFn: () => analyticsService.getCameraAnalytics(params),
  });
}
