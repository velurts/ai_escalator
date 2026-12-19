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
