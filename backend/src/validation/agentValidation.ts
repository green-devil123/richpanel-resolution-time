import { AppError } from '../utils/AppError';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_NAME_LENGTH = 120;

export interface CreateAgentInput {
  name: string;
  email: string;
}

export type UpdateAgentInput = Partial<CreateAgentInput>;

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

function parseEmail(value: unknown): string {
  if (typeof value !== 'string' || !EMAIL_PATTERN.test(value.trim())) {
    throw new AppError('VALIDATION_ERROR', 'email must be a valid email address');
  }
  return value.trim().toLowerCase();
}

export function validateCreateAgentInput(body: unknown): CreateAgentInput {
  const record = asRecord(body);
  return {
    name: parseName(record.name),
    email: parseEmail(record.email),
  };
}

export function validateUpdateAgentInput(body: unknown): UpdateAgentInput {
  const record = asRecord(body);
  const input: UpdateAgentInput = {};

  if (record.name !== undefined) {
    input.name = parseName(record.name);
  }
  if (record.email !== undefined) {
    input.email = parseEmail(record.email);
  }

  if (Object.keys(input).length === 0) {
    throw new AppError(
      'VALIDATION_ERROR',
      'At least one field (name, email) must be provided for update'
    );
  }

  return input;
}

export interface AssignScheduleInput {
  scheduleId: number | null;
}

export function validateAssignScheduleInput(body: unknown): AssignScheduleInput {
  const record = asRecord(body);
  const { scheduleId } = record;

  if (scheduleId === null) {
    return { scheduleId: null };
  }
  if (typeof scheduleId !== 'number' || !Number.isInteger(scheduleId) || scheduleId <= 0) {
    throw new AppError(
      'VALIDATION_ERROR',
      'scheduleId must be a positive integer or null (to unassign)'
    );
  }
  return { scheduleId };
}
