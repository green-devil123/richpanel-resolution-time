/**
 * A curated list of common IANA timezone names for the schedule form's suggestions.
 * The backend accepts any valid IANA zone (validated via Luxon), not just these —
 * this list only improves the input UX, it does not constrain valid values.
 */
export const COMMON_TIMEZONES: readonly string[] = [
  'UTC',
  'Asia/Kolkata',
  'Asia/Dubai',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Asia/Shanghai',
  'Asia/Manila',
  'Australia/Sydney',
  'Europe/London',
  'Europe/Berlin',
  'Europe/Paris',
  'Europe/Madrid',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Sao_Paulo',
  'Pacific/Auckland',
];
