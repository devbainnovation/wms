import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, parseISO } from 'date-fns';

/**
 * Merges Tailwind classes cleanly with conflict resolution.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Formats a Date object or ISO string into readable human date (e.g. 28 Sep 2026).
 */
export function formatDate(date: string | Date | null | undefined, formatPattern = 'dd MMM yyyy'): string {
  if (!date) return 'N/A';
  try {
    const d = typeof date === 'string' ? parseISO(date) : date;
    if (isNaN(d.getTime())) return 'N/A';
    return format(d, formatPattern);
  } catch {
    return 'N/A';
  }
}

/**
 * Formats a Date object or ISO string into readable human date and time (e.g. 28 Sep 2026, 08:30 AM).
 */
export function formatDateTime(date: string | Date | null | undefined): string {
  return formatDate(date, 'dd MMM yyyy, hh:mm a');
}

/**
 * Safely extracts error message from API response or error object.
 */
export function getErrorMessage(error: unknown, defaultMessage = 'An unexpected error occurred.'): string {
  if (!error) return defaultMessage;
  if (typeof error === 'string') return error;

  const err = error as { response?: { data?: { message?: string; error?: string; detail?: string } }; message?: string };
  if (err.response?.data?.message) return err.response.data.message;
  if (err.response?.data?.error) return err.response.data.error;
  if (err.response?.data?.detail) return err.response.data.detail;
  if (err.message) return err.message;

  return defaultMessage;
}
