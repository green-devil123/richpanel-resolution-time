import { IANAZone } from 'luxon';
import { isValidTimeString } from '../domain/business-hours';
import { AppError } from '../utils/AppError';

const MAX_NAME_LENGTH = 120;
const VALID_DAYS_OF_WEEK = [0, 1, 2, 3, 4, 5, 6];

export interface ScheduleDayInput {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isWorkingDay: boolean;
}

export interface CreateScheduleInput {
  name: string;
  timezone: string;
  days: ScheduleDayInput[];
}

export type UpdateScheduleInput = Partial<CreateScheduleInput>;

function asRecord(body: unknown): Record<string, unknown> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new AppError('VALIDATION_ERROR', 'Request body must be a JSON object');
  }
  return body as Record<string, unknown>;
}

function parseName(value: unknown): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new AppError('VALIDATION_ERROR', 'name is required and must be a non-empty string');
  }
  const trimmed = value.trim();
  if (trimmed.length > MAX_NAME_LENGTH) {
    throw new AppError('VALIDATION_ERROR', `name must be at most ${MAX_NAME_LENGTH} characters`);
  }
  return trimmed;
}

function parseTimezone(value: unknown): string {
  if (typeof value !== 'string' || !IANAZone.isValidZone(value)) {
    throw new AppError(
      'VALIDATION_ERROR',
      'timezone must be a valid IANA timezone name (e.g. "Asia/Kolkata")'
    );
  }
  return value;
}

function parseDay(raw: unknown, index: number): ScheduleDayInput {
  if (typeof raw !== 'object' || raw === null) {
    throw new AppError('VALIDATION_ERROR', `days[${index}] must be an object`);
  }
  const { dayOfWeek, startTime, endTime, isWorkingDay } = raw as Record<string, unknown>;

  if (
    typeof dayOfWeek !== 'number' ||
    !Number.isInteger(dayOfWeek) ||
    !VALID_DAYS_OF_WEEK.includes(dayOfWeek)
  ) {
    throw new AppError(
      'VALIDATION_ERROR',
      `days[${index}].dayOfWeek must be an integer between 0 (Sunday) and 6 (Saturday)`
    );
  }
  if (typeof startTime !== 'string' || !isValidTimeString(startTime)) {
    throw new AppError(
      'VALIDATION_ERROR',
      `days[${index}].startTime must be a valid "HH:mm" time string`
    );
  }
  if (typeof endTime !== 'string' || !isValidTimeString(endTime)) {
    throw new AppError(
      'VALIDATION_ERROR',
      `days[${index}].endTime must be a valid "HH:mm" time string`
    );
  }
  if (typeof isWorkingDay !== 'boolean') {
    throw new AppError('VALIDATION_ERROR', `days[${index}].isWorkingDay must be a boolean`);
  }

  return { dayOfWeek, startTime, endTime, isWorkingDay };
}

function parseDays(value: unknown): ScheduleDayInput[] {
  if (!Array.isArray(value) || value.length !== 7) {
    throw new AppError(
      'VALIDATION_ERROR',
      'days must be an array containing exactly 7 entries (one per day of week, 0-6)'
    );
  }

  const days = value.map((raw, index) => parseDay(raw, index));
  const seen = new Set(days.map((day) => day.dayOfWeek));
  if (seen.size !== 7) {
    throw new AppError('VALIDATION_ERROR', 'days must cover each day of week (0-6) exactly once');
  }

  return days.sort((a, b) => a.dayOfWeek - b.dayOfWeek);
}

export function validateCreateScheduleInput(body: unknown): CreateScheduleInput {
  const record = asRecord(body);
  return {
    name: parseName(record.name),
    timezone: parseTimezone(record.timezone),
    days: parseDays(record.days),
  };
}

export function validateUpdateScheduleInput(body: unknown): UpdateScheduleInput {
  const record = asRecord(body);
  const input: UpdateScheduleInput = {};

  if (record.name !== undefined) {
    input.name = parseName(record.name);
  }
  if (record.timezone !== undefined) {
    input.timezone = parseTimezone(record.timezone);
  }
  if (record.days !== undefined) {
    input.days = parseDays(record.days);
  }

  if (Object.keys(input).length === 0) {
    throw new AppError(
      'VALIDATION_ERROR',
      'At least one field (name, timezone, days) must be provided for update'
    );
  }

  return input;
}
