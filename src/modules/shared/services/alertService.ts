import { API_CONFIG } from '@/config/apiConfig';
import { apiClient } from '@/modules/shared/services/apiClient';
import type {
  DailyEventCountItem,
  DailyEventCountParams,
  DailyEventCountResponse,
} from '@/modules/shared/types/dailyEventCount';
import type {
  APIResponse,
  Alert,
  AlertListParams,
  AlertSeverity,
  AlertSummary,
  AlertSummaryParams,
  AlertType,
  EquipmentType,
  PaginatedResponse,
  Pagination,
} from '@/modules/shared/types';
import { normalizeApiError } from '@/modules/shared/utils/errorHandler';

interface BackendAlert {
  id: number | string;
  eventId: string;
  scenario: number;
  operatingMode?: string | null;
  type: AlertType;
  severity: AlertSeverity;
  title?: string | null;
  description?: string | null;
  occurredAt: string;
  receivedAt: string;
  notifiedAt?: string | null;
  acknowledgedAt?: string | null;
  org?: { id: number | string; name: string } | null;
  place?: { id: number | string; name: string; type: EquipmentType } | null;
  device?: { id: number | string; serialNo: string; name?: string | null } | null;
  hasImage?: boolean;
  hasVideo?: boolean;
  rawPayload?: Record<string, unknown> | null;
}

interface BackendAlertListResponse {
  items: BackendAlert[];
  pagination: Pagination;
}

interface BackendAlertSummary {
  total: number;
  bySeverity: Record<AlertSeverity, number>;
  byType: Record<AlertType, number>;
  last24h: { total: number; critical: number };
  topPlaces: Array<{
    id: number | string;
    name: string | null;
    type: EquipmentType | null;
    count: number;
  }>;
}

function mapBackendAlert(raw: BackendAlert): Alert {
  return {
    id: String(raw.id),
    eventId: raw.eventId,
    scenario: raw.scenario,
    operatingMode: raw.operatingMode ?? null,
    type: raw.type,
    severity: raw.severity,
    title: raw.title ?? null,
    description: raw.description ?? null,
    occurredAt: raw.occurredAt,
    receivedAt: raw.receivedAt,
    notifiedAt: raw.notifiedAt ?? null,
    acknowledgedAt: raw.acknowledgedAt ?? null,
    org: raw.org ? { id: String(raw.org.id), name: raw.org.name } : null,
    place: raw.place
      ? { id: String(raw.place.id), name: raw.place.name, type: raw.place.type }
      : null,
    device: raw.device
      ? {
          id: String(raw.device.id),
          serialNo: raw.device.serialNo,
          name: raw.device.name ?? null,
        }
      : null,
    hasImage: Boolean(raw.hasImage),
    hasVideo: Boolean(raw.hasVideo),
    ...(raw.rawPayload !== undefined ? { rawPayload: raw.rawPayload } : {}),
  };
}

/**
 * Always return a relative same-origin path so session cookies are sent
 * both through Vite's dev proxy and under a same-origin production reverse proxy.
 */
export function getAlertMediaUrl(
  id: string | number,
  kind: 'image' | 'video',
  download = false
): string {
  const base =
    kind === 'image'
      ? API_CONFIG.endpoints.ALERTS.image(id)
      : API_CONFIG.endpoints.ALERTS.video(id);
  return download ? `${base}?download=1` : base;
}

export function getAlertErrorMessage(error: unknown, fallback: string): string {
  const normalized = normalizeApiError(error, fallback);
  if (normalized.status === 401) {
    return 'Your session has expired. Please log in again.';
  }
  if (normalized.status === 403 || normalized.status === 404) {
    return normalized.message || 'Alert not found.';
  }
  if (normalized.status === 400) {
    return normalized.message || 'Invalid filter parameters.';
  }
  return normalized.message || fallback;
}

export const alertService = {
  async listAlerts(params?: AlertListParams): Promise<PaginatedResponse<Alert>> {
    const query: Record<string, string | number> = {
      page: params?.page ?? 1,
      limit: params?.limit ?? 20,
    };
    if (params?.orgId) query.orgId = params.orgId;
    if (params?.placeId) query.placeId = params.placeId;
    if (params?.deviceId) query.deviceId = params.deviceId;
    if (params?.type) query.type = params.type;
    if (params?.severity) query.severity = params.severity;
    if (params?.from) query.from = params.from;
    if (params?.to) query.to = params.to;

    const res = await apiClient.get<APIResponse<BackendAlertListResponse>>(
      API_CONFIG.endpoints.ALERTS.list,
      { params: query }
    );
    const data = res.data.data;
    return {
      items: (data.items ?? []).map(mapBackendAlert),
      total: data.pagination?.total ?? 0,
      page: data.pagination?.page ?? Number(query.page),
      pageSize: data.pagination?.limit ?? Number(query.limit),
      totalPages: data.pagination?.totalPages ?? 0,
    };
  },

  async getAlertSummary(params?: AlertSummaryParams): Promise<AlertSummary> {
    const query: Record<string, string> = {};
    if (params?.orgId) query.orgId = params.orgId;
    if (params?.from) query.from = params.from;
    if (params?.to) query.to = params.to;

    const res = await apiClient.get<APIResponse<BackendAlertSummary>>(
      API_CONFIG.endpoints.ALERTS.summary,
      { params: query }
    );
    const raw = res.data.data;
    return {
      total: raw.total ?? 0,
      bySeverity: raw.bySeverity,
      byType: raw.byType,
      last24h: raw.last24h ?? { total: 0, critical: 0 },
      topPlaces: (raw.topPlaces ?? []).map((p) => ({
        id: String(p.id),
        name: p.name ?? null,
        type: p.type ?? null,
        count: p.count ?? 0,
      })),
    };
  },

  async getAlertById(id: string | number): Promise<Alert> {
    const res = await apiClient.get<APIResponse<BackendAlert>>(
      API_CONFIG.endpoints.ALERTS.details(id)
    );
    return mapBackendAlert(res.data.data);
  },

  async getDailyEventCounts(params?: DailyEventCountParams): Promise<DailyEventCountResponse> {
    const query: Record<string, string | number> = {
      page: params?.page ?? 1,
      limit: params?.limit ?? 20,
      sortBy: params?.sortBy ?? 'events',
      sortOrder: params?.sortOrder ?? 'desc',
    };
    if (params?.from) query.from = params.from;
    if (params?.to) query.to = params.to;
    if (params?.orgId) query.orgId = params.orgId;
    if (params?.placeId) query.placeId = params.placeId;
    if (params?.deviceId) query.deviceId = params.deviceId;

    const res = await apiClient.get<
      APIResponse<{
        summary: { totalDevices: number; totalEvents: number; totalAlerts: number };
        items: Array<{
          deviceId: number | string;
          serialNo: string;
          deviceName: string | null;
          place: { id: number | string; name: string; type: EquipmentType } | null;
          org: { id: number | string; name: string } | null;
          eventsCount: number;
          alertsCount: number;
        }>;
        pagination: Pagination;
      }>
    >(API_CONFIG.endpoints.ALERTS.dailyCounts, { params: query });

    const data = res.data.data;
    return {
      summary: data.summary ?? { totalDevices: 0, totalEvents: 0, totalAlerts: 0 },
      items: (data.items ?? []).map(
        (item): DailyEventCountItem => ({
          deviceId: String(item.deviceId),
          serialNo: item.serialNo,
          deviceName: item.deviceName ?? null,
          place: item.place
            ? { id: String(item.place.id), name: item.place.name, type: item.place.type }
            : null,
          org: item.org ? { id: String(item.org.id), name: item.org.name } : null,
          eventsCount: item.eventsCount ?? 0,
          alertsCount: item.alertsCount ?? 0,
        })
      ),
      pagination: data.pagination,
    };
  },
};
