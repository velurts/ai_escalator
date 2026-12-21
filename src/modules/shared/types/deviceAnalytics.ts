import type { DeviceStatus, EquipmentType } from '@/modules/shared/types';

export type HealthMetricKey = 'temp' | 'cpu' | 'ram';
export type HealthAnalyticsRange = '24h' | '7d' | '30d' | 'all';

export interface MetricOhlc {
  open: number;
  close: number;
  min: number;
  max: number;
  sampleCount: number;
}

export interface HealthAnalyticsItem {
  id: string;
  serialNo: string;
  name: string | null;
  status: DeviceStatus;
  org: { id: string; name: string } | null;
  place: { id: string; name: string; type: EquipmentType } | null;
  lastHealthAt: string | null;
  metrics: {
    temp: MetricOhlc | null;
    cpu: MetricOhlc | null;
    ram: MetricOhlc | null;
  };
}

export interface HealthAnalyticsParams {
  range?: HealthAnalyticsRange;
  orgId?: string;
  placeId?: string;
  search?: string;
}

export interface HealthAnalyticsResponse {
  range: HealthAnalyticsRange;
  since: string | null;
  items: HealthAnalyticsItem[];
}
