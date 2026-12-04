import { format, formatDistanceToNow, isValid, parseISO } from 'date-fns';

export function formatDateTime(dateInput?: string | Date | null, pattern = 'MMM dd, yyyy HH:mm'): string {
  if (!dateInput) return '—';
  const date = typeof dateInput === 'string' ? parseISO(dateInput) : dateInput;
  if (!isValid(date)) return '—';
  return format(date, pattern);
}

export function formatDate(dateInput?: string | Date | null): string {
  return formatDateTime(dateInput, 'MMM dd, yyyy');
}

export function formatRelativeTime(dateInput?: string | Date | null): string {
  if (!dateInput) return '—';
  const date = typeof dateInput === 'string' ? parseISO(dateInput) : dateInput;
  if (!isValid(date)) return '—';
  return formatDistanceToNow(date, { addSuffix: true });
}

export function formatDuration(seconds: number): string {
  if (!seconds || seconds < 0) return '0s';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  if (hrs > 0) return `${hrs}h ${mins}m ${secs}s`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}
