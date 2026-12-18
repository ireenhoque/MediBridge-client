export const DHAKA_TIMEZONE = 'Asia/Dhaka';

function toValidDate(value: string | Date): Date | null {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Returns YYYY-MM-DD in Asia/Dhaka for a given Date or ISO timestamp.
 */
export function getDhakaDateStr(value: string | Date = new Date()): string {
  const date = toValidDate(value);
  if (!date) return '';
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: DHAKA_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

/**
 * Formats a date in Bangladesh-local format (e.g., "18 Dec 2026") using Asia/Dhaka.
 */
export function formatDhakaDate(value: string | Date): string {
  const date = toValidDate(value);
  if (!date) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: DHAKA_TIMEZONE,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

/**
 * Formats a time in Bangladesh-local 12-hour format (e.g., "02:30 PM") using Asia/Dhaka.
 */
export function formatDhakaTime(value: string | Date): string {
  const date = toValidDate(value);
  if (!date) return '—';
  return new Intl.DateTimeFormat('en-US', {
    timeZone: DHAKA_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

/**
 * Formats a full date + time in Asia/Dhaka (e.g., "18 Dec 2026, 02:30 PM").
 */
export function formatDhakaDateTime(value: string | Date): string {
  const date = toValidDate(value);
  if (!date) return '—';
  return `${formatDhakaDate(date)}, ${formatDhakaTime(date)}`;
}

/**
 * Formats an appointment slot range in Asia/Dhaka (e.g., "18 Dec 2026 · 02:30 PM – 03:00 PM").
 */
export function formatDhakaSlotRange(start: string | Date, end: string | Date): string {
  return `${formatDhakaDate(start)} · ${formatDhakaTime(start)} – ${formatDhakaTime(end)}`;
}
