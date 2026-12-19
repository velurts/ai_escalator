import { useQuery } from '@tanstack/react-query';
import { placeService } from '@/modules/shared/services/placeService';
import type { PlaceListParams } from '@/modules/shared/types';

export const placeKeys = {
  all: ['places'] as const,
  list: (params?: PlaceListParams) => ['places', 'list', params] as const,
  allList: (params?: Omit<PlaceListParams, 'page' | 'limit'>) =>
    ['places', 'all-list', params] as const,
  detail: (id: string) => ['places', 'detail', id] as const,
};

export function usePlaces(params?: PlaceListParams, enabled = true) {
  return useQuery({
    queryKey: placeKeys.list(params),
    queryFn: () => placeService.getPlaces(params),
    enabled,
  });
}

export function useAllPlaces(
  params?: Omit<PlaceListParams, 'page' | 'limit'>,
  enabled = true
) {
  return useQuery({
    queryKey: placeKeys.allList(params),
    queryFn: () => placeService.getAllPlaces(params),
    enabled,
  });
}

export function usePlace(id: string, enabled = true) {
  return useQuery({
    queryKey: placeKeys.detail(id),
    queryFn: () => placeService.getPlaceById(id),
    enabled: enabled && Boolean(id),
  });
}
