/**
 * Converts a `datetime-local` input value (which has no timezone info, and is
 * interpreted by the browser as the user's local wall-clock time) into a full
 * ISO 8601 string with an explicit offset, suitable for the backend API which
 * requires unambiguous, timezone-aware timestamps.
 */
export function datetimeLocalToIso(value: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

/** Formats an ISO timestamp for display in the user's local timezone. */
export function formatIsoForDisplay(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}
