import { AppError } from './AppError';

export function parsePositiveIntParam(value: string, fieldName: string): number {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    throw new AppError('VALIDATION_ERROR', `${fieldName} must be a positive integer`, 400);
  }
  return num;
}
