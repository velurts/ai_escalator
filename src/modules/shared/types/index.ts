export type EntityStatus = 'Active' | 'Inactive';

export type EquipmentType = 'LIFT' | 'ESCALATOR';

export type EquipmentTypeFilter = 'ALL' | EquipmentType;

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

export interface PlaceOrganizationSummary {
  id: string;
  name: string;
  isActive: boolean;
}

export interface PlaceRecord extends OrganizationPlace {
  orgId: string;
  org: PlaceOrganizationSummary;
}

export interface PlaceListParams {
  page?: number;
  limit?: number;
  search?: string;
  orgId?: number | string;
  type?: EquipmentType | 'ALL' | string;
  status?: 'active' | 'inactive' | 'all' | string;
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
  lastAssignment?: DeviceAssignmentSummary | null;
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
  excludeStatus?: string;
  orgId?: number | string;
  placeId?: number | string;
}

export interface BulkReturnDevicesResponse {
  returnedCount: number;
  items: Device[];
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
  accessPlaces?: UserAccessPlace[];
  accessDevices?: UserAccessDevice[];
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
  accessType?: UserAccessType;
  placeIds?: Array<number | string>;
  deviceIds?: Array<number | string>;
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
  name: string | null;
  serialNo: string;
  placeId: string;
  place?: UserAccessPlace;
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
  expiresAt?: string;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface ListQueryParams {
  page?: number;
  pageSize?: number;
  search?: string;
  organizationId?: string;
  status?: string;
}
