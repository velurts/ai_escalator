import organizationsJson from './data/organizations.json';
import sitesJson from './data/sites.json';
import camerasJson from './data/cameras.json';
import usersJson from './data/users.json';
import rolesJson from './data/roles.json';
import faultsJson from './data/faults.json';
import alertsJson from './data/alerts.json';
import detectionHistoryJson from './data/detection-history.json';
import analyticsJson from './data/analytics.json';
import notificationsJson from './data/notifications.json';
import aiIntegrationJson from './data/ai-integration.json';
import auditLogsJson from './data/audit-logs.json';
import type {
  AIIntegrationServiceStatus,
  Alert,
  AuditLogEntry,
  Camera,
  CameraConnectionHistoryEntry,
  DetectionEvent,
  Fault,
  Notification,
  Organization,
  Role,
  Site,
  User,
} from '@/modules/shared/types';

function clone<T>(data: T): T {
  return JSON.parse(JSON.stringify(data)) as T;
}

export interface MockStoreState {
  organizations: Organization[];
  sites: Site[];
  cameras: Camera[];
  users: User[];
  roles: Role[];
  faults: Fault[];
  alerts: Alert[];
  detectionHistory: DetectionEvent[];
  notifications: Notification[];
  aiIntegration: AIIntegrationServiceStatus[];
  auditLogs: AuditLogEntry[];
  connectionHistory: Record<string, CameraConnectionHistoryEntry[]>;
  analytics: typeof analyticsJson;
}

function createInitialConnectionHistory(cameras: Camera[]): Record<string, CameraConnectionHistoryEntry[]> {
  const map: Record<string, CameraConnectionHistoryEntry[]> = {};
  for (const cam of cameras) {
    map[cam.id] = [
      {
        id: `ch-${cam.id}-1`,
        cameraId: cam.id,
        status: cam.connectionStatus,
        timestamp: cam.lastConnectedTime,
        reason: cam.connectionStatus === 'Offline' ? 'Stream heartbeat timeout' : 'Active stream verified',
      },
      {
        id: `ch-${cam.id}-2`,
        cameraId: cam.id,
        status: 'Online',
        timestamp: '2026-12-03T18:00:00Z',
        reason: 'Scheduled health check passed',
      },
    ];
  }
  return map;
}

const initialCameras = clone(camerasJson) as Camera[];

export const mockStore: MockStoreState = {
  organizations: clone(organizationsJson) as Organization[],
  sites: clone(sitesJson) as Site[],
  cameras: initialCameras,
  users: clone(usersJson) as User[],
  roles: clone(rolesJson) as Role[],
  faults: clone(faultsJson) as Fault[],
  alerts: clone(alertsJson) as Alert[],
  detectionHistory: clone(detectionHistoryJson) as DetectionEvent[],
  notifications: clone(notificationsJson) as Notification[],
  aiIntegration: clone(aiIntegrationJson) as AIIntegrationServiceStatus[],
  auditLogs: clone(auditLogsJson) as AuditLogEntry[],
  connectionHistory: createInitialConnectionHistory(initialCameras),
  analytics: clone(analyticsJson),
};

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
