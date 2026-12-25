import type { EquipmentType, Pagination } from '@/modules/shared/types';

export type DailyCountSortField = 'serialNo' | 'events' | 'alerts';

export interface DailyEventCountItem {
  deviceId: string;
  serialNo: string;
  deviceName: string | null;
  place: {
    id: string;
    name: string;
    type: EquipmentType;
  } | null;
  org: {
    id: string;
    name: string;
  } | null;
  eventsCount: number;
  alertsCount: number;
}

export interface DailyEventCountSummary {
  totalDevices: number;
  totalEvents: number;
  totalAlerts: number;
}

export interface DailyEventCountParams {
  from?: string;
  to?: string;
  orgId?: string;
  placeId?: string;
  deviceId?: string;
  sortBy?: DailyCountSortField;
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface DailyEventCountResponse {
  summary: DailyEventCountSummary;
  items: DailyEventCountItem[];
  pagination: Pagination;
}
