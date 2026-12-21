import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  AlertTriangle,
  Building2,
  Camera,
  FileText,
  Images,
  LayoutDashboard,
  RotateCcw,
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

export const SUPER_ADMIN_NAV_ITEMS: NavGroupItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, to: ROUTES.SUPER_ADMIN.DASHBOARD },
  {
    id: 'organizations',
    label: 'Organization Management',
    icon: Building2,
    to: ROUTES.SUPER_ADMIN.ORGANIZATIONS,
  },
  { id: 'users', label: 'User Management', icon: Users, to: ROUTES.SUPER_ADMIN.USERS },
  { id: 'alerts', label: 'Alerts', icon: AlertTriangle, to: ROUTES.SUPER_ADMIN.ALERTS },
  { id: 'media', label: 'Media', icon: Images, to: ROUTES.SUPER_ADMIN.MEDIA },
  { id: 'cameras', label: 'Device Management', icon: Camera, to: ROUTES.SUPER_ADMIN.CAMERAS },
  {
    id: 'device-health',
    label: 'Device Health',
    icon: Activity,
    to: ROUTES.SUPER_ADMIN.DEVICE_HEALTH,
  },
  {
    id: 'returned-devices',
    label: 'Returned Devices',
    icon: RotateCcw,
    to: ROUTES.SUPER_ADMIN.RETURNED_DEVICES,
  },
];

export const ADMIN_NAV_ITEMS: NavGroupItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, to: ROUTES.ADMIN.DASHBOARD },
  {
    id: 'organizations',
    label: 'Organizations',
    icon: Building2,
    to: ROUTES.ADMIN.ORGANIZATIONS,
  },
  { id: 'users', label: 'User Management', icon: Users, to: ROUTES.ADMIN.USERS },
  { id: 'monitoring', label: 'Camera Monitoring', icon: Video, to: ROUTES.ADMIN.MONITORING },
  { id: 'device-status', label: 'Device Status', icon: Activity, to: ROUTES.ADMIN.DEVICE_STATUS },
  { id: 'alerts', label: 'Alerts', icon: AlertTriangle, to: ROUTES.ADMIN.ALERTS },
  { id: 'media', label: 'Media', icon: Images, to: ROUTES.ADMIN.MEDIA },
  { id: 'faults', label: 'Fault Monitoring', icon: ShieldAlert, to: ROUTES.ADMIN.FAULTS },
  { id: 'reports', label: 'Reports', icon: FileText, to: ROUTES.ADMIN.REPORTS },
];

export const USER_NAV_ITEMS: NavGroupItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, to: ROUTES.USER.DASHBOARD },
  { id: 'monitoring', label: 'Live Monitoring', icon: Video, to: ROUTES.USER.MONITORING },
  { id: 'device-status', label: 'Device Status', icon: Activity, to: ROUTES.USER.DEVICE_STATUS },
  { id: 'cameras', label: 'Camera View', icon: Camera, to: ROUTES.USER.CAMERAS },
  { id: 'faults', label: 'Fault Monitoring', icon: ShieldAlert, to: ROUTES.USER.FAULTS },
  { id: 'alerts', label: 'Alerts', icon: AlertTriangle, to: ROUTES.USER.ALERTS },
  { id: 'media', label: 'Media', icon: Images, to: ROUTES.USER.MEDIA },
  { id: 'reports', label: 'Reports', icon: FileText, to: ROUTES.USER.REPORTS },
];
