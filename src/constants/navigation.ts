import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Building2,
  Camera,
  FileText,
  LayoutDashboard,
  ShieldAlert,
  Users,
  Video,
} from 'lucide-react';
import { ROUTES } from '@/config/routes';

export interface NavSubItem {
  label: string;
  to: string;
}

export interface NavGroupItem {
  id: string;
  label: string;
  icon: LucideIcon;
  to?: string;
  children?: NavSubItem[];
}

export const ADMIN_NAV_ITEMS: NavGroupItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, to: ROUTES.ADMIN.DASHBOARD },
  {
    id: 'organizations',
    label: 'Organization Management',
    icon: Building2,
    to: ROUTES.ADMIN.ORGANIZATIONS
  },
  // {
  //   id: 'sites',
  //   label: 'Site Management',
  //   icon: MapPin,
  //   to: ROUTES.ADMIN.SITES,
  // },
  {
    id: 'cameras',
    label: 'Camera Management',
    icon: Camera,
    to: ROUTES.ADMIN.CAMERAS,
  },
  {
    id: 'users',
    label: 'User Management',
    icon: Users,
    to: ROUTES.ADMIN.USERS,
  },
  {
    id: 'monitoring',
    label: 'Live Monitoring',
    icon: Video,
    to: ROUTES.ADMIN.MONITORING,
  },
  {
    id: 'faults',
    label: 'Fault Management',
    icon: ShieldAlert,
    to: ROUTES.ADMIN.FAULTS,
  },
  // {
  //   id: 'alerts',
  //   label: 'Alert Management',
  //   icon: AlertTriangle,
  //   children: [
  //     { label: 'All Alerts', to: ROUTES.ADMIN.ALERTS },
  //     { label: 'New Alerts', to: ROUTES.ADMIN.ALERTS_NEW },
  //     { label: 'Acknowledged', to: ROUTES.ADMIN.ALERTS_ACKNOWLEDGED },
  //     { label: 'Assigned', to: ROUTES.ADMIN.ALERTS_ASSIGNED },
  //     { label: 'In Progress', to: ROUTES.ADMIN.ALERTS_IN_PROGRESS },
  //     { label: 'Resolved', to: ROUTES.ADMIN.ALERTS_RESOLVED },
  //   ],
  // },
  {
    id: 'analytics',
    label: 'Analytics & Reports',
    icon: BarChart3,
    children: [
      { label: 'Camera Analytics', to: ROUTES.ADMIN.ANALYTICS_CAMERAS },
      { label: 'Fault Analytics', to: ROUTES.ADMIN.ANALYTICS_FAULTS },
      // { label: 'Alert Reports', to: ROUTES.ADMIN.REPORTS_ALERTS },
      // { label: 'Site Reports', to: ROUTES.ADMIN.REPORTS_SITES },
      // { label: 'Organization Reports', to: ROUTES.ADMIN.REPORTS_ORGANIZATIONS },
    ],
  },
  // { id: 'integration', label: 'AI Integration Status', icon: Cpu, to: ROUTES.ADMIN.INTEGRATION },
  // { id: 'audit-logs', label: 'Audit Logs', icon: History, to: ROUTES.ADMIN.AUDIT_LOGS },
  // { id: 'settings', label: 'Settings', icon: Settings, to: ROUTES.ADMIN.SETTINGS },
];

export const USER_NAV_ITEMS: NavGroupItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, to: ROUTES.USER.DASHBOARD },
  {
    id: 'monitoring',
    label: 'Live Monitoring',
    icon: Video,
    to: ROUTES.USER.MONITORING
  },
  {
    id: 'cameras',
    label: 'Camera Management',
    icon: Camera,
    children: [
      { label: 'Camera List', to: ROUTES.USER.CAMERAS },
      { label: 'Camera Status', to: ROUTES.USER.CAMERA_STATUS },
    ],
  },
  {
    id: 'faults',
    label: 'Fault Monitoring',
    icon: ShieldAlert,
    to: ROUTES.USER.FAULTS
  },
  {
    id: 'alerts',
    label: 'Alert Management',
    icon: AlertTriangle,
    to: ROUTES.USER.ALERTS
  },
  // { id: 'history', label: 'Detection History', icon: History, to: ROUTES.USER.HISTORY },
  { id: 'analytics', label: 'Camera Analytics', icon: Activity, to: ROUTES.USER.ANALYTICS },
  { id: 'reports', label: 'Reports', icon: FileText, to: ROUTES.USER.REPORTS },
  // { id: 'notifications', label: 'Notifications', icon: Bell, to: ROUTES.USER.NOTIFICATIONS },
  // { id: 'settings', label: 'Profile & Settings', icon: Settings, to: ROUTES.USER.SETTINGS },
];
