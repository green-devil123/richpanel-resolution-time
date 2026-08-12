// Pure domain types for the business-hours calculation engine.
// This module has ZERO dependency on Express or the database layer — it operates only on
// these plain data shapes so it can be unit-tested in complete isolation.

/**
 * A single day's working-hours configuration.
 *
 * `dayOfWeek` follows the JavaScript `Date#getDay()` convention: 0=Sunday .. 6=Saturday.
 *
 * `startTime`/`endTime` are local wall-clock times in "HH:mm" (24-hour) format, interpreted
 * in the parent schedule's IANA timezone. When `startTime >= endTime` the shift is treated
 * as an overnight shift that spans into the following calendar day
 * (e.g. "18:00" - "02:00" means 18:00 today through 02:00 tomorrow).
 */
export interface ScheduleDayDefinition {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isWorkingDay: boolean;
}

/**
 * A schedule definition as needed by the calculation engine: an IANA timezone plus the
 * working-hours configuration for each day of the week. Days that are not present in
 * `days` are treated as non-working.
 */
export interface ScheduleDefinition {
  timezone: string;
  days: ScheduleDayDefinition[];
}

export interface BusinessTimeResult {
  businessMinutes: number;
  businessHours: number;
}
