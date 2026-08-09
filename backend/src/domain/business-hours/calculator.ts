import { DateTime } from 'luxon';
import { parseTime } from './timeUtils';
import type { BusinessTimeResult, ScheduleDayDefinition, ScheduleDefinition } from './types';

/**
 * Converts a Luxon ISO weekday (1=Monday .. 7=Sunday) to this application's convention
 * of 0=Sunday .. 6=Saturday.
 */
function toAppDayOfWeek(luxonWeekday: number): number {
  return luxonWeekday % 7;
}

function buildDayLookup(days: ScheduleDayDefinition[]): Map<number, ScheduleDayDefinition> {
  const lookup = new Map<number, ScheduleDayDefinition>();
  for (const day of days) {
    lookup.set(day.dayOfWeek, day);
  }
  return lookup;
}

/**
 * Builds the single absolute working interval for a given local calendar day, anchored at
 * `localDayStart` (which must be the start-of-day instant, in the schedule's timezone).
 *
 * Overnight shifts (`startTime >= endTime`, e.g. "18:00" - "02:00") are represented as one
 * interval that spans into the next calendar day — this correctly attributes the whole
 * continuous shift to the day it started on, so it is never double-counted against the
 * following day's own separately configured hours.
 *
 * Returns `null` when the day is not a working day.
 */
function buildWorkingInterval(
  localDayStart: DateTime,
  dayConfig: ScheduleDayDefinition | undefined
): { start: DateTime; end: DateTime } | null {
  if (!dayConfig || !dayConfig.isWorkingDay) {
    return null;
  }

  const startParts = parseTime(dayConfig.startTime);
  const endParts = parseTime(dayConfig.endTime);

  const start = localDayStart.set({
    hour: startParts.hour,
    minute: startParts.minute,
    second: 0,
    millisecond: 0,
  });
  let end = localDayStart.set({
    hour: endParts.hour,
    minute: endParts.minute,
    second: 0,
    millisecond: 0,
  });

  const startMinutesOfDay = startParts.hour * 60 + startParts.minute;
  const endMinutesOfDay = endParts.hour * 60 + endParts.minute;
  if (endMinutesOfDay <= startMinutesOfDay) {
    // Overnight shift (or a "00:00"-"00:00" full-day shift): the end time belongs to the
    // next calendar day. Using `plus({ days: 1 })` (rather than adding 24 literal hours)
    // ensures DST transitions on the following day are handled correctly by Luxon.
    end = end.plus({ days: 1 });
  }

  return { start, end };
}

/**
 * Calculates the number of "business minutes" — the time during which an agent was
 * actually working according to their schedule — that overlap with a ticket's
 * open interval [ticketStart, ticketEnd).
 *
 * This is an interval-based calculation: it walks the calendar days (in the schedule's
 * own IANA timezone) touched by the ticket interval, builds each day's working interval(s),
 * and sums the overlap between each working interval and the ticket interval. It never
 * iterates minute-by-minute, so its cost is proportional to the number of days spanned by
 * the ticket, not the number of minutes.
 *
 * @param ticketStartIso ISO 8601 timestamp (e.g. from `Date#toISOString()`).
 * @param ticketEndIso ISO 8601 timestamp; must be strictly after `ticketStartIso`.
 * @param schedule The agent's schedule definition (timezone + per-day working hours).
 */
export function calculateBusinessMinutes(
  ticketStartIso: string,
  ticketEndIso: string,
  schedule: ScheduleDefinition
): number {
  const ticketStart = DateTime.fromISO(ticketStartIso, { setZone: true });
  const ticketEnd = DateTime.fromISO(ticketEndIso, { setZone: true });

  if (!ticketStart.isValid) {
    throw new Error(`Invalid ticketStart timestamp: "${ticketStartIso}"`);
  }
  if (!ticketEnd.isValid) {
    throw new Error(`Invalid ticketEnd timestamp: "${ticketEndIso}"`);
  }
  if (ticketEnd <= ticketStart) {
    throw new Error('ticketEnd must be strictly after ticketStart');
  }

  const zonedStart = ticketStart.setZone(schedule.timezone);
  const zonedEnd = ticketEnd.setZone(schedule.timezone);
  const dayLookup = buildDayLookup(schedule.days);

  let businessMilliseconds = 0;

  let cursorDayStart = zonedStart.startOf('day');
  const lastDayStart = zonedEnd.startOf('day');

  while (cursorDayStart <= lastDayStart) {
    const dayOfWeek = toAppDayOfWeek(cursorDayStart.weekday);
    const workingInterval = buildWorkingInterval(cursorDayStart, dayLookup.get(dayOfWeek));

    if (workingInterval) {
      const overlapStart = workingInterval.start > zonedStart ? workingInterval.start : zonedStart;
      const overlapEnd = workingInterval.end < zonedEnd ? workingInterval.end : zonedEnd;

      if (overlapStart < overlapEnd) {
        businessMilliseconds += overlapEnd.toMillis() - overlapStart.toMillis();
      }
    }

    cursorDayStart = cursorDayStart.plus({ days: 1 });
  }

  return Math.round(businessMilliseconds / 60000);
}

export function calculateBusinessTime(
  ticketStartIso: string,
  ticketEndIso: string,
  schedule: ScheduleDefinition
): BusinessTimeResult {
  const businessMinutes = calculateBusinessMinutes(ticketStartIso, ticketEndIso, schedule);
  return {
    businessMinutes,
    businessHours: Math.round((businessMinutes / 60) * 100) / 100,
  };
}
