import { applySearchFilter, applySorting, paginate, simulateLatency } from './mockAdapter';
import { generateId, mockStore } from './mockDatabase';
import type {
  AdminDashboardData,
  AIIntegrationServiceStatus,
  Alert,
  AlertStatus,
  AuditLogEntry,
  AuthSession,
  Camera,
  CameraAnalytics,
  CameraConnectionHistoryEntry,
  CameraStatus,
  DetectionEvent,
  Fault,
  EquipmentType,
  ListQueryParams,
  LiveStreamInfo,
  LoginCredentials,
  Notification,
  Organization,
  PaginatedResponse,
  Role,
  Site,
  User,
  UserDashboardData,
} from '@/modules/shared/types';

function inferEquipmentType(nameOrLocation: string): EquipmentType {
  return nameOrLocation.toLowerCase().includes('escalator') ? 'ESCALATOR' : 'LIFT';
}

function enrichSite(site: Site): Site {
  const org = mockStore.organizations.find((o) => o.id === site.organizationId);
  const camCount = mockStore.cameras.filter((c) => c.siteId === site.id).length;
  return {
    ...site,
    equipmentTypes: site.equipmentTypes?.length ? site.equipmentTypes : ['LIFT', 'ESCALATOR'],
    organizationName: org?.name ?? 'Unknown Organization',
    cameraCount: camCount,
  };
}

function enrichCamera(camera: Camera, idx = 0): Camera {
  const org = camera.organizationId
    ? mockStore.organizations.find((o) => o.id === camera.organizationId)
    : undefined;
  const site = camera.siteId ? mockStore.sites.find((s) => s.id === camera.siteId) : undefined;
  const isRunning = camera.connectionStatus === 'Online' && idx % 4 !== 2;
  const equipmentUsageMinutes =
    camera.equipmentUsageMinutes ??
    (camera.connectionStatus === 'Online' ? (isRunning ? 740 + idx * 25 : 310 + idx * 15) : 120);
  const equipmentIdleMinutes = camera.equipmentIdleMinutes ?? 1440 - equipmentUsageMinutes;
  return {
    ...camera,
    equipmentType: camera.equipmentType ?? inferEquipmentType(`${camera.name} ${camera.location}`),
    operationalState: camera.operationalState ?? (isRunning ? 'Running' : 'Idle'),
    equipmentUsageMinutes,
    equipmentIdleMinutes,
    organizationName: camera.organizationId ? (org?.name ?? 'Unknown Organization') : 'Unassigned',
    siteName: site?.name ?? 'Unassigned',
  };
}

function enrichUser(user: User): User {
  const org = mockStore.organizations.find((o) => o.id === user.organizationId);
  return {
    ...user,
    organizationName: org?.name ?? 'Platform Global',
  };
}

function filterByDateRange<T>(
  items: T[],
  getDate: (item: T) => string,
  startDate?: string,
  endDate?: string
): T[] {
  return items.filter((item) => {
    const ts = new Date(getDate(item)).getTime();
    if (startDate && ts < new Date(startDate).getTime()) return false;
    if (endDate) {
      const endTs = new Date(endDate).getTime() + 86400000 - 1;
      if (ts > endTs) return false;
    }
    return true;
  });
}

export const mockHandlers = {
  // AUTH
  async login(credentials: LoginCredentials): Promise<AuthSession> {
    await simulateLatency(220);
    const user = mockStore.users.find(
      (u) => u.username.toLowerCase() === credentials.username.trim().toLowerCase()
    );
    if (!user || (user.password && user.password !== credentials.password)) {
      throw new Error('Invalid username or password. Please verify your credentials.');
    }
    if (user.status !== 'Active') {
      throw new Error('Your account is currently inactive. Contact an administrator.');
    }
    return {
      user: enrichUser(user),
      token: `mock-jwt-${user.id}-${Date.now()}`,
      expiresAt: new Date(Date.now() + 8 * 3600 * 1000).toISOString(),
    };
  },

  async getCurrentUser(userId?: string): Promise<User> {
    await simulateLatency(100);
    const found = (userId ? mockStore.users.find((u) => u.id === userId) : mockStore.users[0]) ?? mockStore.users[0];
    return enrichUser(found);
  },

  // ORGANIZATIONS
  async listOrganizations(params?: ListQueryParams): Promise<PaginatedResponse<Organization>> {
    await simulateLatency();
    let list = [...mockStore.organizations];
    if (params?.status && params.status !== 'ALL') {
      list = list.filter((o) => o.status === params.status);
    }
    list = applySearchFilter(list, params?.search, ['name', 'contactPerson', 'email', 'address']);
    list = applySorting(list, params?.sortBy ?? 'createdAt', params?.sortOrder ?? 'desc');
    return paginate(list, params);
  },

  async getOrganization(id: string): Promise<Organization> {
    await simulateLatency();
    const org = mockStore.organizations.find((o) => o.id === id);
    if (!org) throw new Error('Organization record could not be found.');
    return org;
  },

  async createOrganization(payload: Omit<Organization, 'id' | 'createdAt'>): Promise<Organization> {
    await simulateLatency(180);
    const created: Organization = {
      ...payload,
      id: generateId('org'),
      createdAt: new Date().toISOString(),
    };
    mockStore.organizations.unshift(created);
    return created;
  },

  async updateOrganization(id: string, payload: Partial<Organization>): Promise<Organization> {
    await simulateLatency(160);
    const idx = mockStore.organizations.findIndex((o) => o.id === id);
    if (idx === -1) throw new Error('Unable to update organization: record not found.');
    mockStore.organizations[idx] = { ...mockStore.organizations[idx], ...payload };
    return mockStore.organizations[idx];
  },

  async deleteOrganization(id: string): Promise<void> {
    await simulateLatency(160);
    mockStore.organizations = mockStore.organizations.filter((o) => o.id !== id);
  },

  // SITES
  async listSites(params?: ListQueryParams): Promise<PaginatedResponse<Site>> {
    await simulateLatency();
    let list = mockStore.sites.map(enrichSite);
    if (params?.organizationId && params.organizationId !== 'ALL') {
      list = list.filter((s) => s.organizationId === params.organizationId);
    }
    if (params?.status && params.status !== 'ALL') {
      list = list.filter((s) => s.status === params.status);
    }
    if (params?.equipmentType && params.equipmentType !== 'ALL') {
      const eq = params.equipmentType;
      list = list.filter((s) => s.equipmentTypes.includes(eq));
    }
    list = applySearchFilter(list, params?.search, ['name', 'city', 'state', 'contactPerson', 'organizationName']);
    list = applySorting(list, params?.sortBy ?? 'createdAt', params?.sortOrder ?? 'desc');
    return paginate(list, params);
  },

  async getSite(id: string): Promise<Site> {
    await simulateLatency();
    const site = mockStore.sites.find((s) => s.id === id);
    if (!site) throw new Error('Site record could not be found.');
    return enrichSite(site);
  },

  async createSite(payload: Omit<Site, 'id' | 'createdAt' | 'cameraCount'>): Promise<Site> {
    await simulateLatency(180);
    const created: Site = {
      ...payload,
      id: generateId('site'),
      cameraCount: 0,
      createdAt: new Date().toISOString(),
    };
    mockStore.sites.unshift(created);
    return enrichSite(created);
  },

  async updateSite(id: string, payload: Partial<Site>): Promise<Site> {
    await simulateLatency(160);
    const idx = mockStore.sites.findIndex((s) => s.id === id);
    if (idx === -1) throw new Error('Unable to update site: record not found.');
    mockStore.sites[idx] = { ...mockStore.sites[idx], ...payload };
    return enrichSite(mockStore.sites[idx]);
  },

  async deleteSite(id: string): Promise<void> {
    await simulateLatency(160);
    mockStore.sites = mockStore.sites.filter((s) => s.id !== id);
  },

  // CAMERAS
  async listCameras(params?: ListQueryParams): Promise<PaginatedResponse<Camera>> {
    await simulateLatency();
    let list = mockStore.cameras.map(enrichCamera);
    if (params?.organizationId && params.organizationId !== 'ALL') {
      if (params.organizationId === 'UNASSIGNED') {
        list = list.filter((c) => !c.organizationId);
      } else {
        list = list.filter((c) => c.organizationId === params.organizationId);
      }
    }
    if (params?.siteId && params.siteId !== 'ALL') {
      list = list.filter((c) => c.siteId === params.siteId);
    }
    if (params?.status && params.status !== 'ALL') {
      list = list.filter((c) => c.connectionStatus === params.status);
    }
    if (params?.equipmentType && params.equipmentType !== 'ALL') {
      list = list.filter((c) => c.equipmentType === params.equipmentType);
    }
    list = applySearchFilter(list, params?.search, [
      'name',
      'referenceId',
      'location',
      'cameraType',
      'siteName',
      'organizationName',
    ]);
    list = applySorting(list, params?.sortBy ?? 'createdAt', params?.sortOrder ?? 'desc');
    return paginate(list, params);
  },

  async getCamera(id: string): Promise<Camera> {
    await simulateLatency();
    const cam = mockStore.cameras.find((c) => c.id === id);
    if (!cam) throw new Error('Unable to load camera information.');
    return enrichCamera(cam);
  },

  async createCamera(payload: Omit<Camera, 'id' | 'createdAt'>): Promise<Camera> {
    await simulateLatency(180);
    const created: Camera = {
      ...payload,
      id: generateId('cam'),
      createdAt: new Date().toISOString(),
    };
    mockStore.cameras.unshift(created);
    mockStore.connectionHistory[created.id] = [
      {
        id: generateId('ch'),
        cameraId: created.id,
        status: created.connectionStatus,
        timestamp: created.lastConnectedTime,
        reason: 'Camera registered in platform',
      },
    ];
    return enrichCamera(created);
  },

  async updateCamera(id: string, payload: Partial<Camera>): Promise<Camera> {
    await simulateLatency(160);
    const idx = mockStore.cameras.findIndex((c) => c.id === id);
    if (idx === -1) throw new Error('Unable to update camera: record not found.');
    mockStore.cameras[idx] = { ...mockStore.cameras[idx], ...payload };
    return enrichCamera(mockStore.cameras[idx]);
  },

  async deleteCamera(id: string): Promise<void> {
    await simulateLatency(160);
    mockStore.cameras = mockStore.cameras.filter((c) => c.id !== id);
  },

  async getCameraConnectionHistory(cameraId: string): Promise<CameraConnectionHistoryEntry[]> {
    await simulateLatency(100);
    return mockStore.connectionHistory[cameraId] ?? [];
  },

  // MONITORING
  async getCameraStatuses(params?: ListQueryParams): Promise<CameraStatus[]> {
    await simulateLatency(100);
    let cams = mockStore.cameras;
    if (params?.organizationId && params.organizationId !== 'ALL') {
      if (params.organizationId === 'UNASSIGNED') {
        cams = cams.filter((c) => !c.organizationId);
      } else {
        cams = cams.filter((c) => c.organizationId === params.organizationId);
      }
    }
    if (params?.siteId && params.siteId !== 'ALL') {
      cams = cams.filter((c) => c.siteId === params.siteId);
    }
    if (params?.equipmentType && params.equipmentType !== 'ALL') {
      cams = cams.filter(
        (c) =>
          (c.equipmentType ?? inferEquipmentType(`${c.name} ${c.location}`)) ===
          params.equipmentType
      );
    }
    return cams.map((c, idx) => {
      const site = mockStore.sites.find((s) => s.id === c.siteId);
      const eqType = c.equipmentType ?? inferEquipmentType(`${c.name} ${c.location}`);
      const isRunning = c.connectionStatus === 'Online' && idx % 4 !== 2;
      const usageTimeMinutes = c.connectionStatus === 'Online' ? (isRunning ? 740 + idx * 25 : 310 + idx * 15) : 120;
      const noUsageTimeMinutes = 1440 - usageTimeMinutes;
      return {
        cameraId: c.id,
        cameraName: c.name,
        siteName: site?.name ?? 'Unknown Site',
        equipmentType: eqType,
        connectionStatus: c.connectionStatus,
        aiProcessingStatus: c.aiProcessingStatus,
        operationalState: isRunning ? 'Running' : 'Idle',
        usageTimeMinutes,
        noUsageTimeMinutes,
        uptimePercent: c.connectionStatus === 'Online' ? 99.2 : c.connectionStatus === 'Connecting' ? 84.5 : 41.0,
        fps: c.connectionStatus === 'Online' ? 30 : 0,
        latencyMs: c.connectionStatus === 'Online' ? 42 : undefined,
        lastHeartbeat: c.lastConnectedTime,
      };
    });
  },

  async getLiveStream(cameraId: string): Promise<LiveStreamInfo> {
    await simulateLatency(120);
    const cam = mockStore.cameras.find((c) => c.id === cameraId);
    if (!cam) throw new Error('Live video stream is unavailable.');
    return {
      cameraId: cam.id,
      streamUrl: cam.streamReference,
      playbackFormat: cam.streamFormat === 'rtsp-proxy' ? 'unsupported' : (cam.streamFormat ?? 'hls'),
      isPlayableInBrowser: cam.connectionStatus === 'Online' && cam.streamFormat !== 'rtsp-proxy',
      aiOverlayEnabled: cam.aiProcessingStatus === 'Processing',
      detectedBoxes:
        cam.connectionStatus === 'Online' && cam.aiProcessingStatus === 'Processing'
          ? [
              {
                id: 'box-1',
                label: 'Monitoring Zone Active',
                confidence: 0.96,
                x: 18,
                y: 22,
                width: 44,
                height: 52,
                severity: 'Information',
              },
            ]
          : [],
      lastUpdated: new Date().toISOString(),
    };
  },

  // FAULTS
  async listFaults(params?: ListQueryParams): Promise<PaginatedResponse<Fault>> {
    await simulateLatency();
    let list = mockStore.faults.map((f) => {
      const cam = mockStore.cameras.find((c) => c.id === f.cameraId);
      const eqType = f.equipmentType ?? cam?.equipmentType ?? inferEquipmentType(`${f.cameraName} ${f.eventName}`);
      return { ...f, equipmentType: eqType };
    });
    if (params?.organizationId && params.organizationId !== 'ALL') {
      list = list.filter((f) => f.organizationId === params.organizationId);
    }
    if (params?.siteId && params.siteId !== 'ALL') {
      list = list.filter((f) => f.siteId === params.siteId);
    }
    if (params?.cameraId && params.cameraId !== 'ALL') {
      list = list.filter((f) => f.cameraId === params.cameraId);
    }
    if (params?.equipmentType && params.equipmentType !== 'ALL') {
      list = list.filter((f) => f.equipmentType === params.equipmentType);
    }
    if (params?.severity && params.severity !== 'ALL') {
      list = list.filter((f) => f.severity === params.severity);
    }
    if (params?.status && params.status !== 'ALL') {
      list = list.filter((f) => f.status === params.status);
    }
    list = filterByDateRange(list, (f) => f.detectionTimestamp, params?.startDate, params?.endDate);
    list = applySearchFilter(list, params?.search, [
      'eventId',
      'eventName',
      'cameraName',
      'siteName',
      'eventCategory',
      'description',
    ]);
    list = applySorting(list, params?.sortBy ?? 'detectionTimestamp', params?.sortOrder ?? 'desc');
    return paginate(list, params);
  },

  async getFault(id: string): Promise<Fault> {
    await simulateLatency();
    const fault = mockStore.faults.find((f) => f.id === id);
    if (!fault) throw new Error('Fault record could not be found.');
    return fault;
  },

  // ALERTS
  async listAlerts(params?: ListQueryParams): Promise<PaginatedResponse<Alert>> {
    await simulateLatency();
    let list = [...mockStore.alerts];
    if (params?.organizationId && params.organizationId !== 'ALL') {
      list = list.filter((a) => a.organizationId === params.organizationId);
    }
    if (params?.siteId && params.siteId !== 'ALL') {
      list = list.filter((a) => a.siteId === params.siteId);
    }
    if (params?.cameraId && params.cameraId !== 'ALL') {
      list = list.filter((a) => a.cameraId === params.cameraId);
    }
    if (params?.status && params.status !== 'ALL') {
      list = list.filter((a) => a.status === params.status);
    }
    if (params?.severity && params.severity !== 'ALL') {
      list = list.filter((a) => a.severity === params.severity);
    }
    list = filterByDateRange(list, (a) => a.createdAt, params?.startDate, params?.endDate);
    list = applySearchFilter(list, params?.search, ['title', 'eventId', 'cameraName', 'siteName', 'assignedToName']);
    list = applySorting(list, params?.sortBy ?? 'createdAt', params?.sortOrder ?? 'desc');
    return paginate(list, params);
  },

  async updateAlertStatus(
    id: string,
    payload: {
      status: AlertStatus;
      actorName: string;
      notes?: string;
      assignedToUserId?: string;
      assignedToName?: string;
    }
  ): Promise<Alert> {
    await simulateLatency(180);
    const idx = mockStore.alerts.findIndex((a) => a.id === id);
    if (idx === -1) throw new Error('Unable to update alert status.');
    const existing = mockStore.alerts[idx];
    const now = new Date().toISOString();
    const updated: Alert = {
      ...existing,
      status: payload.status,
      updatedAt: now,
      acknowledgedBy:
        payload.status === 'Acknowledged' && !existing.acknowledgedBy
          ? payload.actorName
          : existing.acknowledgedBy,
      acknowledgedAt:
        payload.status === 'Acknowledged' && !existing.acknowledgedAt ? now : existing.acknowledgedAt,
      assignedToUserId: payload.assignedToUserId ?? existing.assignedToUserId,
      assignedToName: payload.assignedToName ?? existing.assignedToName,
      resolvedAt: payload.status === 'Resolved' || payload.status === 'Closed' ? now : existing.resolvedAt,
      resolutionNotes: payload.notes ?? existing.resolutionNotes,
      history: [
        ...existing.history,
        {
          id: generateId('ah'),
          action: `Status changed to ${payload.status}`,
          performedBy: payload.actorName,
          timestamp: now,
          notes: payload.notes,
          fromStatus: existing.status,
          toStatus: payload.status,
        },
      ],
    };
    mockStore.alerts[idx] = updated;
    return updated;
  },

  // DETECTION HISTORY
  async listDetectionHistory(params?: ListQueryParams): Promise<PaginatedResponse<DetectionEvent>> {
    await simulateLatency();
    let list = [...mockStore.detectionHistory];
    if (params?.organizationId && params.organizationId !== 'ALL') {
      list = list.filter((d) => d.organizationId === params.organizationId);
    }
    if (params?.siteId && params.siteId !== 'ALL') {
      list = list.filter((d) => d.siteId === params.siteId);
    }
    if (params?.cameraId && params.cameraId !== 'ALL') {
      list = list.filter((d) => d.cameraId === params.cameraId);
    }
    if (params?.severity && params.severity !== 'ALL') {
      list = list.filter((d) => d.severity === params.severity);
    }
    if (params?.category && params.category !== 'ALL') {
      list = list.filter((d) => d.eventCategory === params.category);
    }
    list = filterByDateRange(list, (d) => d.detectionTime, params?.startDate, params?.endDate);
    list = applySearchFilter(list, params?.search, ['eventId', 'eventName', 'cameraName', 'siteName']);
    list = applySorting(list, params?.sortBy ?? 'detectionTime', params?.sortOrder ?? 'desc');
    return paginate(list, params);
  },

  // USERS & ROLES
  async listUsers(params?: ListQueryParams): Promise<PaginatedResponse<User>> {
    await simulateLatency();
    let list = mockStore.users.map(enrichUser);
    if (params?.organizationId && params.organizationId !== 'ALL') {
      list = list.filter((u) => u.organizationId === params.organizationId);
    }
    if (params?.status && params.status !== 'ALL') {
      list = list.filter((u) => u.status === params.status);
    }
    list = applySearchFilter(list, params?.search, ['fullName', 'username', 'role', 'organizationName']);
    list = applySorting(list, params?.sortBy ?? 'createdAt', params?.sortOrder ?? 'desc');
    return paginate(list, params);
  },

  async createUser(payload: Omit<User, 'id' | 'createdAt'>): Promise<User> {
    await simulateLatency(180);
    const created: User = {
      ...payload,
      id: generateId('usr'),
      createdAt: new Date().toISOString(),
    };
    mockStore.users.unshift(created);
    return enrichUser(created);
  },

  async updateUser(id: string, payload: Partial<User>): Promise<User> {
    await simulateLatency(160);
    const idx = mockStore.users.findIndex((u) => u.id === id);
    if (idx === -1) throw new Error('Unable to update user: record not found.');
    mockStore.users[idx] = { ...mockStore.users[idx], ...payload };
    return enrichUser(mockStore.users[idx]);
  },

  async deleteUser(id: string): Promise<void> {
    await simulateLatency(160);
    mockStore.users = mockStore.users.filter((u) => u.id !== id);
  },

  async listRoles(): Promise<Role[]> {
    await simulateLatency(100);
    return [...mockStore.roles];
  },

  // DASHBOARDS
  async getAdminDashboard(): Promise<AdminDashboardData> {
    await simulateLatency(150);
    const cams = mockStore.cameras.map(enrichCamera);
    const online = cams.filter((c) => c.connectionStatus === 'Online').length;
    const offline = cams.filter((c) => c.connectionStatus === 'Offline').length;
    const connecting = cams.filter((c) => c.connectionStatus === 'Connecting').length;
    const activeAIEvents = cams.filter((c) => c.aiProcessingStatus === 'Processing').length;
    const activeAlerts = mockStore.alerts.filter((a) => a.status !== 'Resolved' && a.status !== 'Closed').length;
    const criticalAlerts = mockStore.alerts.filter(
      (a) => a.severity === 'Critical' && a.status !== 'Resolved' && a.status !== 'Closed'
    ).length;

    const orgCameraDistribution = mockStore.organizations.map((org) => {
      const orgCams = cams.filter((c) => c.organizationId === org.id);
      return {
        name: org.name,
        value: orgCams.length,
        online: orgCams.filter((c) => c.connectionStatus === 'Online').length,
        offline: orgCams.filter((c) => c.connectionStatus !== 'Online').length,
      };
    });

    const siteCameraDistribution = mockStore.sites.map((site) => {
      const siteCams = cams.filter((c) => c.siteId === site.id);
      return {
        name: site.name,
        value: siteCams.length,
        online: siteCams.filter((c) => c.connectionStatus === 'Online').length,
        offline: siteCams.filter((c) => c.connectionStatus !== 'Online').length,
      };
    });

    const alertSeverityDistribution = [
      {
        name: 'Critical',
        value: mockStore.alerts.filter((a) => a.severity === 'Critical').length,
        color: '#DC2626',
      },
      {
        name: 'Warning',
        value: mockStore.alerts.filter((a) => a.severity === 'Warning').length,
        color: '#D97706',
      },
      {
        name: 'Information',
        value: mockStore.alerts.filter((a) => a.severity === 'Information').length,
        color: '#0EA5E9',
      },
    ];

    return {
      stats: {
        totalOrganizations: mockStore.organizations.length,
        totalSites: mockStore.sites.length,
        totalCameras: cams.length,
        totalLifts: cams.filter((c) => c.equipmentType === 'LIFT').length,
        totalEscalators: cams.filter((c) => c.equipmentType === 'ESCALATOR').length,
        onlineCameras: online,
        offlineCameras: offline,
        connectingCameras: connecting,
        activeAIEvents,
        totalDetectedFaults: mockStore.faults.length,
        activeAlerts,
        criticalAlerts,
      },
      connectivityOverview: [
        { name: 'Online', value: online, color: '#16A36A' },
        { name: 'Offline', value: offline, color: '#DC2626' },
        { name: 'Connecting', value: connecting, color: '#D97706' },
        {
          name: 'Unknown',
          value: cams.filter((c) => c.connectionStatus === 'Unknown').length,
          color: '#64748B',
        },
      ],
      orgCameraDistribution,
      siteCameraDistribution,
      dailyFaultTrend: mockStore.analytics.dailyStats,
      alertSeverityDistribution,
      recentEvents: mockStore.detectionHistory.slice(0, 5),
      recentAlerts: mockStore.alerts.slice(0, 5),
      cameraStatuses: await this.getCameraStatuses(),
    };
  },

  async getUserDashboard(organizationId?: string, assignedSiteIds?: string[]): Promise<UserDashboardData> {
    await simulateLatency(150);
    let cams = mockStore.cameras.map(enrichCamera);
    let faults = [...mockStore.faults];
    let alerts = [...mockStore.alerts];
    let sites = mockStore.sites.map(enrichSite);

    if (organizationId) {
      cams = cams.filter((c) => c.organizationId === organizationId);
      faults = faults.filter((f) => f.organizationId === organizationId);
      alerts = alerts.filter((a) => a.organizationId === organizationId);
      sites = sites.filter((s) => s.organizationId === organizationId);
    }
    if (assignedSiteIds && assignedSiteIds.length > 0) {
      cams = cams.filter((c) => (c.siteId ? assignedSiteIds.includes(c.siteId) : false));
      faults = faults.filter((f) => assignedSiteIds.includes(f.siteId));
      alerts = alerts.filter((a) => assignedSiteIds.includes(a.siteId));
      sites = sites.filter((s) => assignedSiteIds.includes(s.id));
    }

    const online = cams.filter((c) => c.connectionStatus === 'Online').length;
    const offline = cams.filter((c) => c.connectionStatus === 'Offline').length;
    const connecting = cams.filter((c) => c.connectionStatus === 'Connecting').length;
    const activeAlertsList = alerts.filter((a) => a.status !== 'Resolved' && a.status !== 'Closed');

    return {
      stats: {
        assignedSites: sites.length,
        totalCameras: cams.length,
        onlineCameras: online,
        offlineCameras: offline,
        connectingCameras: connecting,
        activeAIEvents: cams.filter((c) => c.aiProcessingStatus === 'Processing').length,
        totalDetectedFaults: faults.length,
        activeAlerts: activeAlertsList.length,
        criticalAlerts: activeAlertsList.filter((a) => a.severity === 'Critical').length,
      },
      availabilityTrend: mockStore.analytics.dailyStats,
      dailyDetectionTrend: mockStore.analytics.dailyStats,
      cameraEventSummary: cams.map((c) => ({
        name: c.name,
        value: faults.filter((f) => f.cameraId === c.id).length,
      })),
      siteCameraSummary: sites.map((s) => ({
        name: s.name,
        value: cams.filter((c) => c.siteId === s.id).length,
        online: cams.filter((c) => c.siteId === s.id && c.connectionStatus === 'Online').length,
        offline: cams.filter((c) => c.siteId === s.id && c.connectionStatus !== 'Online').length,
      })),
      recentFaults: faults.slice(0, 5),
      activeAlerts: activeAlertsList.slice(0, 5),
      previewCameras: cams.slice(0, 4),
    };
  },

  // ANALYTICS
  async getCameraAnalytics(params?: ListQueryParams): Promise<CameraAnalytics> {
    await simulateLatency(140);
    let cams = mockStore.cameras.map(enrichCamera);
    let faults = [...mockStore.faults];

    if (params?.organizationId && params.organizationId !== 'ALL') {
      cams = cams.filter((c) => c.organizationId === params.organizationId);
      faults = faults.filter((f) => f.organizationId === params.organizationId);
    }
    if (params?.siteId && params.siteId !== 'ALL') {
      cams = cams.filter((c) => c.siteId === params.siteId);
      faults = faults.filter((f) => f.siteId === params.siteId);
    }

    const cameraEventCounts = cams.map((c, idx) => {
      const camFaults = faults.filter((f) => f.cameraId === c.id);
      const isRunning = c.connectionStatus === 'Online' && idx % 4 !== 2;
      const runningTimeMinutes =
        c.connectionStatus === 'Online' ? (isRunning ? 740 + idx * 25 : 310 + idx * 15) : 120;
      const idleTimeMinutes = 1440 - runningTimeMinutes;
      return {
        cameraId: c.id,
        cameraName: c.name,
        siteName: c.siteName ?? '',
        totalEvents: camFaults.length,
        runningTimeMinutes,
        idleTimeMinutes,
        criticalCount: camFaults.filter((f) => f.severity === 'Critical').length,
        warningCount: camFaults.filter((f) => f.severity === 'Warning').length,
      };
    });

    const siteMap = new Map<string, number>();
    for (const f of faults) {
      siteMap.set(f.siteName, (siteMap.get(f.siteName) ?? 0) + 1);
    }

    return {
      availabilitySummary: mockStore.analytics.availabilitySummary,
      onlineOfflineTrends: mockStore.analytics.dailyStats,
      cameraEventCounts,
      dailyStats: mockStore.analytics.dailyStats,
      weeklyStats: mockStore.analytics.weeklyStats,
      monthlyStats: mockStore.analytics.monthlyStats,
      severityDistribution: [
        { name: 'Critical', value: faults.filter((f) => f.severity === 'Critical').length, color: '#DC2626' },
        { name: 'Warning', value: faults.filter((f) => f.severity === 'Warning').length, color: '#D97706' },
        { name: 'Information', value: faults.filter((f) => f.severity === 'Information').length, color: '#0EA5E9' },
      ],
      siteDetectionComparison: Array.from(siteMap.entries()).map(([name, value]) => ({ name, value })),
    };
  },

  // SYSTEM / NOTIFICATIONS
  async listNotifications(): Promise<Notification[]> {
    await simulateLatency(80);
    return [...mockStore.notifications];
  },

  async markNotificationRead(id: string): Promise<void> {
    await simulateLatency(60);
    const idx = mockStore.notifications.findIndex((n) => n.id === id);
    if (idx !== -1) mockStore.notifications[idx].read = true;
  },

  async markAllNotificationsRead(): Promise<void> {
    await simulateLatency(60);
    mockStore.notifications = mockStore.notifications.map((n) => ({ ...n, read: true }));
  },

  async listAIIntegrationStatus(): Promise<AIIntegrationServiceStatus[]> {
    await simulateLatency(120);
    return [...mockStore.aiIntegration];
  },

  async listAuditLogs(params?: ListQueryParams): Promise<PaginatedResponse<AuditLogEntry>> {
    await simulateLatency(120);
    let list = [...mockStore.auditLogs];
    list = applySearchFilter(list, params?.search, ['actorName', 'action', 'resourceType', 'details']);
    list = applySorting(list, params?.sortBy ?? 'timestamp', params?.sortOrder ?? 'desc');
    return paginate(list, params);
  },
};
