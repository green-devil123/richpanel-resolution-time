import { DateTime } from 'luxon';
import { AppError } from '../utils/AppError';

export interface ResolutionReportInput {
  startTime: string;
  endTime: string;
}

function asRecord(body: unknown): Record<string, unknown> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new AppError('VALIDATION_ERROR', 'Request body must be a JSON object');
  }
  return body as Record<string, unknown>;
}

function parseIsoTimestamp(value: unknown, fieldName: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new AppError('VALIDATION_ERROR', `${fieldName} is required and must be an ISO 8601 timestamp string`);
  }
  const parsed = DateTime.fromISO(value, { setZone: true });
  if (!parsed.isValid) {
    throw new AppError('VALIDATION_ERROR', `${fieldName} must be a valid ISO 8601 timestamp`);
  }
  return value;
}

export function validateResolutionReportInput(body: unknown): ResolutionReportInput {
  const record = asRecord(body);
  const startTime = parseIsoTimestamp(record.startTime, 'startTime');
  const endTime = parseIsoTimestamp(record.endTime, 'endTime');

  const start = DateTime.fromISO(startTime, { setZone: true });
  const end = DateTime.fromISO(endTime, { setZone: true });

  if (end <= start) {
    throw new AppError(
      'INVALID_DATE_RANGE',
      'Ticket end time must be after start time',
      400
    );
  }

  return { startTime, endTime };
}
