export const ROUTES = {
  LOGIN: '/login',
  UNAUTHORIZED: '/unauthorized',
  FORBIDDEN: '/forbidden',

  SUPER_ADMIN: {
    ROOT: '/super-admin',
    DASHBOARD: '/super-admin/dashboard',
    ORGANIZATIONS: '/super-admin/organizations',
    ORGANIZATION_DETAILS: (id = ':id') => `/super-admin/organizations/${id}`,
    USERS: '/super-admin/users',
    CAMERAS: '/super-admin/cameras',
    CAMERA_DETAILS: (id = ':id') => `/super-admin/cameras/${id}`,
  },

  ADMIN: {
    ROOT: '/admin',
    DASHBOARD: '/admin/dashboard',
    CAMERAS: '/admin/cameras',
    CAMERA_DETAILS: (id = ':id') => `/admin/cameras/${id}`,
    USERS: '/admin/users',
    MONITORING: '/admin/monitoring',
    MONITORING_LIFT: '/admin/monitoring/lift',
    MONITORING_ESCALATOR: '/admin/monitoring/escalator',
    CAMERA_EVENTS: '/admin/camera-events',
    FAULTS: '/admin/faults',
    REPORTS: '/admin/reports',
    SETTINGS: '/admin/settings',
  },

  USER: {
    ROOT: '/user',
    DASHBOARD: '/user/dashboard',
    MONITORING: '/user/monitoring',
    MONITORING_LIFT: '/user/monitoring/lift',
    MONITORING_ESCALATOR: '/user/monitoring/escalator',
    CAMERAS: '/user/cameras',
    CAMERA_DETAILS: (id = ':id') => `/user/cameras/${id}`,
    FAULTS: '/user/faults',
    ALERTS: '/user/alerts',
    REPORTS: '/user/reports',
    PROFILE: '/user/profile',
  },
} as const;
