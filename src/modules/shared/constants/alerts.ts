import type {
  AlertSeverity,
  AlertType,
  CommandStatus,
  CommandType,
} from '@/modules/shared/types';

export const ALERT_TYPES: AlertType[] = [
  'RUNNING_EMPTY',
  'PERSON_WAITING_IDLE',
  'ESCALATOR_USED_AS_STAIRS',
  'WALKING_DURING_MAINTENANCE',
  'LIFT_EMERGENCY',
  'MAINTENANCE_DETECTED',
  'OTHER',
];

export const ALERT_TYPE_LABELS: Record<AlertType, string> = {
  RUNNING_EMPTY: 'Escalator running empty',
  PERSON_WAITING_IDLE: 'Person waiting on idle escalator',
  ESCALATOR_USED_AS_STAIRS: 'Escalator used as stairs',
  WALKING_DURING_MAINTENANCE: 'Walking during maintenance',
  LIFT_EMERGENCY: 'Lift emergency',
  MAINTENANCE_DETECTED: 'Maintenance detected',
  OTHER: 'Other event',
};

export const ALERT_SEVERITIES: AlertSeverity[] = ['CRITICAL', 'WARNING', 'INFO'];

export const ALERT_SEVERITY_LABELS: Record<AlertSeverity, string> = {
  INFO: 'Info',
  WARNING: 'Warning',
  CRITICAL: 'Critical',
};

export const ALERT_SEVERITY_STYLES: Record<AlertSeverity, string> = {
  INFO: 'bg-sky-50 text-sky-700 border-sky-200',
  WARNING: 'bg-amber-50 text-amber-800 border-amber-200',
  CRITICAL: 'bg-red-50 text-red-700 border-red-200',
};

export const ALERT_SEVERITY_BAR_STYLES: Record<AlertSeverity, string> = {
  INFO: 'bg-sky-500',
  WARNING: 'bg-amber-500',
  CRITICAL: 'bg-red-500',
};

export const COMMAND_TYPES: CommandType[] = ['DEVICE_STATUS', 'CAMERA_TEMP_URL'];

export const COMMAND_TYPE_LABELS: Record<CommandType, string> = {
  DEVICE_STATUS: 'Device Status',
  CAMERA_TEMP_URL: 'Camera Temp URL',
};

export const COMMAND_STATUSES: CommandStatus[] = [
  'PENDING',
  'RECEIVED',
  'ACCEPTED',
  'PROCESSING',
  'SUCCESS',
  'REJECTED',
  'FAILED',
  'EXPIRED',
  'TIMEOUT',
];

export const COMMAND_FINAL_STATUSES = new Set<CommandStatus>([
  'SUCCESS',
  'REJECTED',
  'FAILED',
  'EXPIRED',
  'TIMEOUT',
]);

export const COMMAND_STEPS = ['Sent', 'Received', 'Accepted', 'Processing', 'Done'] as const;

export function getCommandStepIndex(status: CommandStatus): number {
  switch (status) {
    case 'PENDING':
      return 0;
    case 'RECEIVED':
      return 1;
    case 'ACCEPTED':
      return 2;
    case 'PROCESSING':
      return 3;
    case 'SUCCESS':
    case 'REJECTED':
    case 'FAILED':
    case 'EXPIRED':
    case 'TIMEOUT':
      return 4;
    default:
      return 0;
  }
}

export const COMMAND_STATUS_STYLES: Record<CommandStatus, string> = {
  PENDING: 'bg-slate-100 text-slate-700 border-slate-200',
  RECEIVED: 'bg-sky-50 text-sky-700 border-sky-200',
  ACCEPTED: 'bg-sky-50 text-sky-700 border-sky-200',
  PROCESSING: 'bg-amber-50 text-amber-800 border-amber-200',
  SUCCESS: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  REJECTED: 'bg-red-50 text-red-700 border-red-200',
  FAILED: 'bg-red-50 text-red-700 border-red-200',
  EXPIRED: 'bg-slate-100 text-slate-600 border-slate-200',
  TIMEOUT: 'bg-amber-50 text-amber-800 border-amber-200',
};

export function getCommandTerminalMessage(status: CommandStatus): string | null {
  switch (status) {
    case 'REJECTED':
      return 'The device rejected the command';
    case 'FAILED':
      return 'The device failed to run the command';
    case 'TIMEOUT':
      return 'No response from the device';
    case 'EXPIRED':
      return 'The link has expired';
    default:
      return null;
  }
}

/** Convert a local YYYY-MM-DD date string to start-of-local-day ISO string. */
export function localDateStartToIso(dateStr: string): string | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return undefined;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d, 0, 0, 0, 0);
  return Number.isNaN(dt.getTime()) ? undefined : dt.toISOString();
}

/** Convert a local YYYY-MM-DD date string to end-of-local-day (23:59:59.999) ISO string. */
export function localDateEndToIso(dateStr: string): string | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return undefined;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d, 23, 59, 59, 999);
  return Number.isNaN(dt.getTime()) ? undefined : dt.toISOString();
}
