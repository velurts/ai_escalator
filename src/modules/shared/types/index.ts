export type EntityStatus = 'Active' | 'Inactive';

export type EquipmentType = 'LIFT' | 'ESCALATOR';

export type EquipmentTypeFilter = 'ALL' | EquipmentType;

export type CameraConnectionStatus = 'Online' | 'Offline' | 'Connecting' | 'Unknown';

export type AIProcessingStatus = 'Processing' | 'Not Processing' | 'Error' | 'Unknown';

export type SeverityLevel = 'Critical' | 'Warning' | 'Information';

export type FaultStatus = 'Active' | 'Acknowledged' | 'Resolved' | 'Archived';

export type AlertStatus =
  | 'New'
  | 'Acknowledged'
  | 'Assigned'
  | 'In Progress'
  | 'Resolved'
  | 'Closed';

export type UserRoleName =
  | 'Super Admin'
  | 'Admin'
  | 'Customer Admin'
  | 'Site Manager'
  | 'Viewer';

export interface APIResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  timestamp: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface APIError {
  code: string;
  message: string;
  status?: number;
  details?: Record<string, string[]>;
}

export interface OrganizationPlace {
  id: string;
  name: string;
  type: EquipmentType;
  address: string | null;
  city: string | null;
  status: string;
  underMaintenance: boolean;
  maintenanceSince: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  activeDevices: number;
}

export interface Organization {
  id: string;
  name: string;
  logoUrl?: string;
  contactPerson: string;
  email?: string;
  phone: string;
  address: string;
  status: EntityStatus;
  isActive?: boolean;
  placesCount?: number;
  totalPlaces?: number;
  totalUsers?: number;
  totalAdmins?: number;
  activeDevices?: number;
  places?: OrganizationPlace[];
  createdAt: string;
  updatedAt?: string;
}

export interface Site {
  id: string;
  name: string;
  organizationId: string;
  organizationName?: string;
  address: string;
  city: string;
  state: string;
  country: string;
  contactPerson: string;
  contactNumber: string;
  cameraCount: number;
  equipmentTypes: EquipmentType[];
  status: EntityStatus;
  createdAt: string;
}

export type DeviceStatus = 'IN_STOCK' | 'ASSIGNED' | 'RETURNED' | 'FAULTY' | 'RETIRED';

export interface DeviceAssignmentSummary {
  id: string;
  assignedAt: string;
  returnedAt?: string | null;
  returnReason?: string | null;
  org: {
    id: string;
    name: string;
  };
  place: {
    id: string;
    name: string;
    type: EquipmentType;
  };
}

export interface Device {
  id: string;
  serialNo: string;
  name: string | null;
  status: DeviceStatus;
  hasMic: boolean;
  lastSeenAt: string | null;
  lastHealthAt: string | null;
  createdAt: string;
  updatedAt: string;
  streamUrl?: string | null;
  lastHealth?: Record<string, unknown> | null;
  currentAssignment: DeviceAssignmentSummary | null;
  assignments?: DeviceAssignmentSummary[];
}

export interface CreateDevicePayload {
  serialNo: string;
  name?: string | null;
  streamUrl?: string | null;
  hasMic?: boolean;
  placeId?: number | string;
  orgId?: number | string;
}

export interface UpdateDevicePayload {
  serialNo?: string;
  name?: string | null;
  streamUrl?: string | null;
  hasMic?: boolean;
}

export interface DeviceListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: DeviceStatus | 'all' | string;
  orgId?: number | string;
  placeId?: number | string;
}

export interface BulkReturnDevicesResponse {
  returnedCount: number;
  items: Device[];
}

export interface CameraConnectionHistoryEntry {
  id: string;
  cameraId: string;
  status: CameraConnectionStatus;
  timestamp: string;
  reason?: string;
}

export interface Camera {
  id: string;
  name: string;
  referenceId: string;
  organizationId?: string;
  organizationName?: string;
  siteId?: string;
  siteName?: string;
  location: string;
  description?: string;
  cameraType: string;
  equipmentType?: EquipmentType;
  streamReference: string;
  streamFormat?: 'hls' | 'webrtc' | 'mjpeg' | 'mp4' | 'rtsp-proxy';
  connectionStatus: CameraConnectionStatus;
  aiProcessingStatus: AIProcessingStatus;
  operationalState?: 'Running' | 'Idle';
  equipmentUsageMinutes?: number;
  equipmentIdleMinutes?: number;
  lastConnectedTime: string;
  installationDate: string;
  createdAt: string;
  isActive: boolean;
}

export interface CameraStatus {
  cameraId: string;
  cameraName: string;
  siteName: string;
  equipmentType?: EquipmentType;
  connectionStatus: CameraConnectionStatus;
  aiProcessingStatus: AIProcessingStatus;
  operationalState?: 'Running' | 'Idle';
  usageTimeMinutes?: number;
  noUsageTimeMinutes?: number;
  uptimePercent: number;
  fps?: number;
  latencyMs?: number;
  lastHeartbeat: string;
}

export interface LiveStreamInfo {
  cameraId: string;
  streamUrl: string;
  playbackFormat: 'hls' | 'webrtc' | 'mp4' | 'mjpeg' | 'unsupported';
  isPlayableInBrowser: boolean;
  aiOverlayEnabled: boolean;
  detectedBoxes?: Array<{
    id: string;
    label: string;
    confidence: number;
    x: number;
    y: number;
    width: number;
    height: number;
    severity?: SeverityLevel;
  }>;
  lastUpdated: string;
}

export interface Role {
  id: string;
  name: UserRoleName;
  description: string;
  permissions: string[];
  isSystemRole: boolean;
}

export interface SuperAdmin {
  id: string;
  name: string;
  username: string;
  role: string;
  orgId: string | null;
  isActive: boolean;
  status: EntityStatus;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminOrganizationSummary {
  id: string;
  name: string;
  isActive: boolean;
}

export interface AdminAccount {
  id: string;
  name: string;
  username: string;
  role: string;
  orgId: string | null;
  emails: string[];
  mobile: string | null;
  emailNotificationEnabled: boolean;
  smsNotificationEnabled: boolean;
  isActive: boolean;
  status: EntityStatus;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
  organizations: AdminOrganizationSummary[];
}

export type UserAccessType = 'ALL' | 'SELECTED';

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface UserOrganization {
  id: string;
  name: string;
  isActive: boolean;
}

export interface User {
  id: string;
  name?: string;
  fullName: string;
  username: string;
  password?: string;
  phone: string;
  orgId?: string | null;
  organizationId: string;
  organizationName?: string;
  org?: UserOrganization | null;
  accessType?: UserAccessType;
  emails?: string[];
  mobile?: string | null;
  emailNotificationEnabled?: boolean;
  smsNotificationEnabled?: boolean;
  isActive?: boolean;
  assignedSiteIds: string[];
  assignedCameraIds: string[];
  role: UserRoleName;
  permissions: string[];
  status: EntityStatus;
  avatarUrl?: string;
  createdAt: string;
  updatedAt?: string;
  lastLoginAt?: string | null;
}

export interface UserListResponse {
  items: User[];
  pagination: Pagination;
}

export type UserDetailsResponse = User;

export interface CreateUserPayload {
  name: string;
  username: string;
  password: string;
  orgId: number | string;
  emails?: string[];
  mobile?: string | null;
  emailNotificationEnabled?: boolean;
  smsNotificationEnabled?: boolean;
}

export interface UpdateUserPayload {
  name?: string;
  username?: string;
  emails?: string[];
  mobile?: string | null;
  emailNotificationEnabled?: boolean;
  smsNotificationEnabled?: boolean;
}

export interface UserAccessPlace {
  id: string;
  name: string;
  type: EquipmentType;
}

export interface UserAccessDevice {
  id: string;
  name: string;
  serialNo: string;
  placeId: string;
}

export interface UserAccessConfig {
  accessType: UserAccessType;
  places: UserAccessPlace[];
  devices: UserAccessDevice[];
}

export interface UpdateUserAccessPayload {
  accessType: UserAccessType;
  placeIds?: Array<number | string>;
  deviceIds?: Array<number | string>;
}

export interface UpdateUserStatusPayload {
  isActive: boolean;
}

export interface ResetUserPasswordPayload {
  newPassword: string;
}

export interface AuthSession {
  user: User;
  token: string;
  expiresAt: string;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface Fault {
  id: string;
  eventId: string;
  cameraId: string;
  cameraName: string;
  organizationId: string;
  organizationName: string;
  siteId: string;
  siteName: string;
  eventName: string;
  eventCategory: string;
  equipmentType?: EquipmentType;
  severity: SeverityLevel;
  description: string;
  detectionTimestamp: string;
  durationSeconds: number;
  evidenceSnapshotUrl?: string;
  evidenceVideoUrl?: string;
  status: FaultStatus;
}

export interface AlertHistoryEntry {
  id: string;
  action: string;
  performedBy: string;
  timestamp: string;
  notes?: string;
  fromStatus?: AlertStatus;
  toStatus?: AlertStatus;
}

export interface Alert {
  id: string;
  faultId: string;
  eventId: string;
  title: string;
  cameraId: string;
  cameraName: string;
  organizationId: string;
  organizationName: string;
  siteId: string;
  siteName: string;
  severity: SeverityLevel;
  status: AlertStatus;
  assignedToUserId?: string;
  assignedToName?: string;
  acknowledgedBy?: string;
  acknowledgedAt?: string;
  resolvedAt?: string;
  resolutionNotes?: string;
  evidenceSnapshotUrl?: string;
  evidenceVideoUrl?: string;
  createdAt: string;
  updatedAt: string;
  history: AlertHistoryEntry[];
}

export interface DetectionEvent {
  id: string;
  eventId: string;
  cameraId: string;
  cameraName: string;
  organizationId: string;
  organizationName: string;
  siteId: string;
  siteName: string;
  eventName: string;
  eventCategory: string;
  equipmentType?: EquipmentType;
  severity: SeverityLevel;
  detectionTime: string;
  durationSeconds: number;
  evidenceSnapshotUrl?: string;
  evidenceVideoUrl?: string;
  status: string;
}

export interface DashboardStats {
  totalOrganizations: number;
  totalSites: number;
  totalCameras: number;
  totalLifts?: number;
  totalEscalators?: number;
  onlineCameras: number;
  offlineCameras: number;
  connectingCameras: number;
  activeAIEvents: number;
  totalDetectedFaults: number;
  activeAlerts: number;
  criticalAlerts: number;
}

export interface TimeSeriesPoint {
  date: string;
  label: string;
  faults: number;
  warnings: number;
  critical: number;
  onlineRate?: number;
}

export interface DistributionItem {
  name: string;
  value: number;
  online?: number;
  offline?: number;
  color?: string;
}

export interface AdminDashboardData {
  stats: DashboardStats;
  connectivityOverview: DistributionItem[];
  orgCameraDistribution: DistributionItem[];
  siteCameraDistribution: DistributionItem[];
  dailyFaultTrend: TimeSeriesPoint[];
  alertSeverityDistribution: DistributionItem[];
  recentEvents: DetectionEvent[];
  recentAlerts: Alert[];
  cameraStatuses: CameraStatus[];
}

export interface UserDashboardData {
  stats: Omit<DashboardStats, 'totalOrganizations' | 'totalSites'> & {
    assignedSites: number;
  };
  availabilityTrend: TimeSeriesPoint[];
  dailyDetectionTrend: TimeSeriesPoint[];
  cameraEventSummary: DistributionItem[];
  siteCameraSummary: DistributionItem[];
  recentFaults: Fault[];
  activeAlerts: Alert[];
  previewCameras: Camera[];
}

export interface CameraAnalytics {
  availabilitySummary: {
    averageUptimePercent: number;
    totalOnlineHours: number;
    totalOfflineHours: number;
    mttrMinutes: number;
  };
  onlineOfflineTrends: TimeSeriesPoint[];
  cameraEventCounts: Array<{
    cameraId: string;
    cameraName: string;
    siteName: string;
    totalEvents: number;
    runningTimeMinutes: number;
    idleTimeMinutes: number;
    criticalCount: number;
    warningCount: number;
  }>;
  dailyStats: TimeSeriesPoint[];
  weeklyStats: TimeSeriesPoint[];
  monthlyStats: TimeSeriesPoint[];
  severityDistribution: DistributionItem[];
  siteDetectionComparison: DistributionItem[];
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  severity: SeverityLevel;
  read: boolean;
  createdAt: string;
  link?: string;
}

export interface AIIntegrationServiceStatus {
  id: string;
  serviceName: string;
  provider: string;
  status: 'Healthy' | 'Degraded' | 'Offline';
  latencyMs: number;
  activeStreams: number;
  lastHeartbeat: string;
  version: string;
}

export interface AuditLogEntry {
  id: string;
  actorName: string;
  actorRole: UserRoleName;
  action: string;
  resourceType: string;
  resourceId: string;
  details: string;
  ipAddress: string;
  timestamp: string;
}

export interface ListQueryParams {
  page?: number;
  pageSize?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  organizationId?: string;
  siteId?: string;
  cameraId?: string;
  status?: string;
  severity?: string;
  category?: string;
  equipmentType?: EquipmentTypeFilter;
  startDate?: string;
  endDate?: string;
}
