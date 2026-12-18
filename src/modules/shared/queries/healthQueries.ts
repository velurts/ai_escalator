import { useQuery } from '@tanstack/react-query';
import { healthService } from '@/modules/shared/services/healthService';

export function useHealthCheck() {
  return useQuery({
    queryKey: ['health'],
    queryFn: () => healthService.checkHealth(),
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 30 * 1000,
  });
}
