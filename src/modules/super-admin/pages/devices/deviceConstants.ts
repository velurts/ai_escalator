import { z } from 'zod';
import type { DeviceStatus } from '@/modules/shared/types';

export const SERIAL_REGEX = /^[A-Za-z0-9._-]+$/;
const ALLOWED_PROTOCOLS = new Set(['http:', 'https:', 'rtsp:', 'rtsps:', 'rtmp:', 'rtmps:']);

export function isValidStreamUrl(value: string): boolean {
  if (!value.trim()) return true;
  try {
    const parsed = new URL(value.trim());
    return ALLOWED_PROTOCOLS.has(parsed.protocol);
  } catch {
    return false;
  }
}

export const deviceSerialSchema = z
  .string()
  .trim()
  .min(3, 'Serial number must be between 3 and 64 characters')
  .max(64, 'Serial number must be between 3 and 64 characters')
  .refine((v) => !/[\s/+#]/.test(v), {
    message: 'Serial number cannot contain whitespace or the characters /, +, or #',
  })
  .refine((v) => SERIAL_REGEX.test(v), {
    message: 'Serial number may contain only letters, numbers, ., _, and -',
  });

export const ALLOWED_NEXT_DEVICE_STATUSES: Record<DeviceStatus, DeviceStatus[]> = {
  RETURNED: ['IN_STOCK', 'FAULTY', 'RETIRED'],
  IN_STOCK: ['FAULTY', 'RETIRED'],
  FAULTY: ['IN_STOCK', 'RETIRED'],
  ASSIGNED: [],
  RETIRED: [],
};

export const DEVICE_STATUS_LABELS: Record<DeviceStatus, string> = {
  IN_STOCK: 'In Stock',
  ASSIGNED: 'Assigned',
  RETURNED: 'Returned',
  FAULTY: 'Faulty',
  RETIRED: 'Retired',
};

export const DEVICE_STATUS_BADGE_CLASSES: Record<DeviceStatus, string> = {
  IN_STOCK: 'bg-sky-50 text-sky-700 border border-sky-200',
  ASSIGNED: 'bg-emerald-50 text-[#123B32] border border-emerald-200',
  RETURNED: 'bg-amber-50 text-amber-700 border border-amber-200',
  FAULTY: 'bg-red-50 text-red-700 border border-red-200',
  RETIRED: 'bg-slate-100 text-slate-500 border border-slate-200',
};
