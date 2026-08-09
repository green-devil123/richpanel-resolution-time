import { DAY_LABELS_SHORT, DISPLAY_DAY_ORDER } from './dayOfWeek';
import type { ScheduleDay } from '../types/schedule';

interface DayGroup {
  key: string;
  isWorkingDay: boolean;
  startTime: string;
  endTime: string;
  days: number[];
}

/**
 * Produces a compact, human-readable summary of a schedule's working days, e.g.
 * "Mon-Fri 09:00-18:00, Sat-Sun OFF". This is purely a display concern — it does not
 * perform any business-hours calculation.
 */
export function summarizeWorkingDays(days: ScheduleDay[]): string {
  const byDayOfWeek = new Map(days.map((day) => [day.dayOfWeek, day]));
  const ordered = DISPLAY_DAY_ORDER.map((dow) => byDayOfWeek.get(dow)).filter(
    (day): day is ScheduleDay => day !== undefined
  );

  const groups: DayGroup[] = [];
  for (const day of ordered) {
    const key = day.isWorkingDay ? `${day.startTime}-${day.endTime}` : 'OFF';
    const last = groups[groups.length - 1];
    if (last && last.key === key) {
      last.days.push(day.dayOfWeek);
    } else {
      groups.push({
        key,
        isWorkingDay: day.isWorkingDay,
        startTime: day.startTime,
        endTime: day.endTime,
        days: [day.dayOfWeek],
      });
    }
  }

  if (groups.length === 0) {
    return 'No days configured';
  }

  return groups
    .map((group) => {
      const labels = group.days.map((dow) => DAY_LABELS_SHORT[dow]);
      const dayLabel = labels.length > 1 ? `${labels[0]}-${labels[labels.length - 1]}` : labels[0];
      const hoursLabel = group.isWorkingDay ? `${group.startTime}-${group.endTime}` : 'OFF';
      return `${dayLabel} ${hoursLabel}`;
    })
    .join(', ');
}
