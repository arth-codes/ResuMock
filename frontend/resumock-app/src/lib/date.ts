// Shared date helpers for consistent calendar-day keys.
// All heatmap/history keys use the user's LOCAL calendar day (YYYY-MM-DD).

/** Format a Date as a local YYYY-MM-DD key. */
export function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Safely derive a date key from an API value (ISO string or Date).
 * Invalid/empty input returns null so callers can skip it defensively.
 */
export function dateKeyFromInput(value: unknown): string | null {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value as string);
  if (Number.isNaN(d.getTime())) return null;
  return toDateKey(d);
}

/** Local YYYY-MM-DD key for "right now". */
export function todayKey(): string {
  return toDateKey(new Date());
}