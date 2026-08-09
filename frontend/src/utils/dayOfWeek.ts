/** dayOfWeek: 0=Sunday .. 6=Saturday, matching the backend convention. */
export const DAY_LABELS: readonly string[] = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export const DAY_LABELS_SHORT: readonly string[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Display order for the schedule form/list: Monday first, Sunday last. */
export const DISPLAY_DAY_ORDER: readonly number[] = [1, 2, 3, 4, 5, 6, 0];

export function createDefaultDays() {
  return DISPLAY_DAY_ORDER.map((dayOfWeek) => ({
    dayOfWeek,
    startTime: '09:00',
    endTime: '18:00',
    isWorkingDay: dayOfWeek >= 1 && dayOfWeek <= 5,
  })).sort((a, b) => a.dayOfWeek - b.dayOfWeek);
}
