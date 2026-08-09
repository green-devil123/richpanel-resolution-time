import { calculateBusinessMinutes, calculateBusinessTime } from '../../src/domain/business-hours';
import type { ScheduleDayDefinition, ScheduleDefinition } from '../../src/domain/business-hours';

const WEEKDAYS = [1, 2, 3, 4, 5];
const WEEKEND = [0, 6];

function weekdaySchedule(
  timezone: string,
  startTime: string,
  endTime: string
): ScheduleDefinition {
  const days: ScheduleDayDefinition[] = [
    ...WEEKDAYS.map((dayOfWeek) => ({ dayOfWeek, startTime, endTime, isWorkingDay: true })),
    ...WEEKEND.map((dayOfWeek) => ({
      dayOfWeek,
      startTime: '00:00',
      endTime: '00:00',
      isWorkingDay: false,
    })),
  ];
  return { timezone, days };
}

function allDaysSchedule(
  timezone: string,
  startTime: string,
  endTime: string
): ScheduleDefinition {
  const days: ScheduleDayDefinition[] = [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
    dayOfWeek,
    startTime,
    endTime,
    isWorkingDay: true,
  }));
  return { timezone, days };
}

// Reference week used throughout: 2024-01-01 is a Monday.
//   Mon 2024-01-01, Tue 01-02, Wed 01-03, Thu 01-04, Fri 01-05, Sat 01-06, Sun 01-07, Mon 01-08.

describe('calculateBusinessMinutes', () => {
  describe('same-day scenarios (09:00-18:00 UTC, Mon-Fri)', () => {
    const schedule = weekdaySchedule('UTC', '09:00', '18:00');

    it('same day, fully inside the shift → 4 hours', () => {
      const minutes = calculateBusinessMinutes(
        '2024-01-01T10:00:00.000Z',
        '2024-01-01T14:00:00.000Z',
        schedule
      );
      expect(minutes).toBe(240);
    });

    it('ticket starts before the shift → counts only from shift start', () => {
      const minutes = calculateBusinessMinutes(
        '2024-01-01T07:00:00.000Z',
        '2024-01-01T12:00:00.000Z',
        schedule
      );
      expect(minutes).toBe(180);
    });

    it('ticket ends after the shift → counts only until shift end', () => {
      const minutes = calculateBusinessMinutes(
        '2024-01-01T15:00:00.000Z',
        '2024-01-01T22:00:00.000Z',
        schedule
      );
      expect(minutes).toBe(180);
    });

    it('ticket entirely after the shift → 0 minutes', () => {
      const minutes = calculateBusinessMinutes(
        '2024-01-01T20:00:00.000Z',
        '2024-01-01T23:00:00.000Z',
        schedule
      );
      expect(minutes).toBe(0);
    });

    it('ticket entirely before the shift → 0 minutes', () => {
      const minutes = calculateBusinessMinutes(
        '2024-01-01T05:00:00.000Z',
        '2024-01-01T08:00:00.000Z',
        schedule
      );
      expect(minutes).toBe(0);
    });

    it('exact boundaries, ticket === shift window → 9 hours', () => {
      const minutes = calculateBusinessMinutes(
        '2024-01-01T09:00:00.000Z',
        '2024-01-01T18:00:00.000Z',
        schedule
      );
      expect(minutes).toBe(540);
    });

    it('ticket ends exactly at shift start → 0 minutes (no double count)', () => {
      const minutes = calculateBusinessMinutes(
        '2024-01-01T07:00:00.000Z',
        '2024-01-01T09:00:00.000Z',
        schedule
      );
      expect(minutes).toBe(0);
    });

    it('ticket starts exactly at shift end → 0 minutes (no double count)', () => {
      const minutes = calculateBusinessMinutes(
        '2024-01-01T18:00:00.000Z',
        '2024-01-01T20:00:00.000Z',
        schedule
      );
      expect(minutes).toBe(0);
    });
  });

  describe('weekends', () => {
    const schedule = weekdaySchedule('UTC', '09:00', '18:00');

    it('ticket entirely on a non-working weekend day → 0 minutes', () => {
      const minutes = calculateBusinessMinutes(
        '2024-01-06T10:00:00.000Z', // Saturday
        '2024-01-06T15:00:00.000Z',
        schedule
      );
      expect(minutes).toBe(0);
    });

    it('ticket spanning Friday close through Monday open → 3 hours', () => {
      // Friday 17:00 -> 18:00 (1h) + Saturday/Sunday off (0h) + Monday 09:00 -> 11:00 (2h)
      const minutes = calculateBusinessMinutes(
        '2024-01-05T17:00:00.000Z', // Friday
        '2024-01-08T11:00:00.000Z', // Monday
        schedule
      );
      expect(minutes).toBe(180);
    });
  });

  describe('multi-day tickets', () => {
    const schedule = weekdaySchedule('UTC', '09:00', '18:00');

    it('spans Monday through Thursday → 31 hours', () => {
      // Mon 11:00->18:00 (7h) + Tue 9h + Wed 9h + Thu 09:00->15:00 (6h) = 31h
      const minutes = calculateBusinessMinutes(
        '2024-01-01T11:00:00.000Z', // Monday
        '2024-01-04T15:00:00.000Z', // Thursday
        schedule
      );
      expect(minutes).toBe(31 * 60);
    });
  });

  describe('overnight shifts', () => {
    const schedule = weekdaySchedule('UTC', '18:00', '02:00');

    it('a full overnight shift (18:00-02:00) → 8 hours', () => {
      const minutes = calculateBusinessMinutes(
        '2024-01-01T18:00:00.000Z', // Monday 18:00
        '2024-01-02T02:00:00.000Z', // Tuesday 02:00
        schedule
      );
      expect(minutes).toBe(8 * 60);
    });

    it('a ticket landing inside an overnight shift → 5 hours', () => {
      // Monday 20:00 -> 24:00 (4h) + Tuesday 00:00 -> 01:00 (1h) = 5h
      const minutes = calculateBusinessMinutes(
        '2024-01-01T20:00:00.000Z', // Monday 20:00
        '2024-01-02T01:00:00.000Z', // Tuesday 01:00
        schedule
      );
      expect(minutes).toBe(5 * 60);
    });

    it("does not double-count the overnight spillover against the next day's own shift", () => {
      // Ticket ends exactly when Monday's overnight interval ends (Tuesday 02:00); Tuesday's
      // own 18:00-02:00 shift must contribute nothing since it hasn't started yet.
      const minutes = calculateBusinessMinutes(
        '2024-01-01T18:00:00.000Z',
        '2024-01-02T02:00:00.000Z',
        schedule
      );
      expect(minutes).toBe(8 * 60);
    });
  });

  describe('timezone handling', () => {
    it('correctly converts a UTC ticket into the schedule timezone (Asia/Kolkata, UTC+5:30)', () => {
      const schedule = weekdaySchedule('Asia/Kolkata', '09:00', '18:00');
      // 2024-01-02T02:00Z = 07:30 IST, 2024-01-02T10:00Z = 15:30 IST (same local day, Tuesday)
      // Overlap with 09:00-18:00 IST => 09:00-15:30 = 6.5 hours
      const minutes = calculateBusinessMinutes(
        '2024-01-02T02:00:00.000Z',
        '2024-01-02T10:00:00.000Z',
        schedule
      );
      expect(minutes).toBe(6.5 * 60);
    });

    it('produces a different (correct) result than naively comparing raw UTC hours would', () => {
      // If the engine incorrectly compared 02:00-10:00 directly against 09:00-18:00 (ignoring
      // timezone), it would wrongly compute a 1-hour overlap (09:00-10:00) instead of 6.5 hours.
      const schedule = weekdaySchedule('Asia/Kolkata', '09:00', '18:00');
      const minutes = calculateBusinessMinutes(
        '2024-01-02T02:00:00.000Z',
        '2024-01-02T10:00:00.000Z',
        schedule
      );
      expect(minutes).not.toBe(60);
    });

    it('works correctly for America/New_York (UTC-5)', () => {
      const schedule = weekdaySchedule('America/New_York', '09:00', '17:00');
      // 2024-01-02 (Tuesday) 14:00Z-18:00Z = 09:00-13:00 EST → fully inside shift = 4h
      const minutes = calculateBusinessMinutes(
        '2024-01-02T14:00:00.000Z',
        '2024-01-02T18:00:00.000Z',
        schedule
      );
      expect(minutes).toBe(4 * 60);
    });
  });

  describe('daylight saving time', () => {
    it('a full local calendar day spanning the US spring-forward transition is only 23 hours', () => {
      // US DST 2024: clocks jump from 02:00 to 03:00 on Sunday, 2024-03-10 (America/New_York).
      // A schedule with a full "00:00"-"00:00" working day, ticketed for exactly local
      // midnight-to-midnight on that date, must yield 23h (1380 min) of business time, not the
      // naive 24h (1440 min) — proving the engine walks *calendar* days via a timezone-aware
      // library rather than adding literal 24-hour blocks.
      const schedule = allDaysSchedule('America/New_York', '00:00', '00:00');
      const minutes = calculateBusinessMinutes(
        '2024-03-10T05:00:00.000Z', // 2024-03-10T00:00:00 EST (UTC-5)
        '2024-03-11T04:00:00.000Z', // 2024-03-11T00:00:00 EDT (UTC-4)
        schedule
      );
      expect(minutes).toBe(23 * 60);
    });

    it('a full local calendar day spanning the US fall-back transition is 25 hours', () => {
      // US DST 2024: clocks fall back from 02:00 to 01:00 on Sunday, 2024-11-03.
      const schedule = allDaysSchedule('America/New_York', '00:00', '00:00');
      const minutes = calculateBusinessMinutes(
        '2024-11-03T04:00:00.000Z', // 2024-11-03T00:00:00 EDT (UTC-4)
        '2024-11-04T05:00:00.000Z', // 2024-11-04T00:00:00 EST (UTC-5)
        schedule
      );
      expect(minutes).toBe(25 * 60);
    });
  });

  describe('zero business time', () => {
    it('a working day marked isWorkingDay: false contributes 0 minutes even with hours configured', () => {
      const schedule: ScheduleDefinition = {
        timezone: 'UTC',
        days: [{ dayOfWeek: 6, startTime: '09:00', endTime: '18:00', isWorkingDay: false }],
      };
      const minutes = calculateBusinessMinutes(
        '2024-01-06T09:00:00.000Z', // Saturday
        '2024-01-06T18:00:00.000Z',
        schedule
      );
      expect(minutes).toBe(0);
    });

    it('a day missing from the schedule entirely is treated as non-working', () => {
      const schedule: ScheduleDefinition = { timezone: 'UTC', days: [] };
      const minutes = calculateBusinessMinutes(
        '2024-01-01T09:00:00.000Z',
        '2024-01-01T18:00:00.000Z',
        schedule
      );
      expect(minutes).toBe(0);
    });
  });

  describe('invalid ranges', () => {
    const schedule = weekdaySchedule('UTC', '09:00', '18:00');

    it('throws when ticketEnd equals ticketStart', () => {
      expect(() =>
        calculateBusinessMinutes(
          '2024-01-01T10:00:00.000Z',
          '2024-01-01T10:00:00.000Z',
          schedule
        )
      ).toThrow();
    });

    it('throws when ticketEnd is before ticketStart', () => {
      expect(() =>
        calculateBusinessMinutes(
          '2024-01-01T14:00:00.000Z',
          '2024-01-01T10:00:00.000Z',
          schedule
        )
      ).toThrow();
    });

    it('throws on a malformed timestamp', () => {
      expect(() =>
        calculateBusinessMinutes('not-a-date', '2024-01-01T10:00:00.000Z', schedule)
      ).toThrow();
    });
  });
});

describe('calculateBusinessTime', () => {
  it('returns both businessMinutes and businessHours (rounded to 2 decimals)', () => {
    const schedule = weekdaySchedule('UTC', '09:00', '18:00');
    const result = calculateBusinessTime(
      '2024-01-01T09:00:00.000Z',
      '2024-01-01T18:00:00.000Z',
      schedule
    );
    expect(result).toEqual({ businessMinutes: 540, businessHours: 9 });
  });

  it('computes fractional hours correctly (e.g. 23h30m → 23.5h)', () => {
    const schedule = weekdaySchedule('UTC', '00:00', '23:30');
    const result = calculateBusinessTime(
      '2024-01-01T00:00:00.000Z',
      '2024-01-01T23:30:00.000Z',
      schedule
    );
    expect(result.businessMinutes).toBe(23 * 60 + 30);
    expect(result.businessHours).toBe(23.5);
  });
});
