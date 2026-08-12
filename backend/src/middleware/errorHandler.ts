import type { NextFunction, Request, Response } from 'express';
import { QueryFailedError } from 'typeorm';
import { AppError } from '../utils/AppError';

interface ErrorResponseBody {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

// MySQL error codes as surfaced by the mysql2 driver (TypeORM's `QueryFailedError` copies the
// driver error's own properties, including `code`, onto itself — see `driverError` below).
const MYSQL_DUPLICATE_ENTRY = 'ER_DUP_ENTRY';
const MYSQL_FK_NO_REFERENCED_ROW = 'ER_NO_REFERENCED_ROW_2';
const MYSQL_FK_ROW_IS_REFERENCED = 'ER_ROW_IS_REFERENCED_2';

/**
 * Translates known MySQL error codes (surfaced through TypeORM's `QueryFailedError`) into a
 * safe, user-facing AppError so a raw database error (table/column names, SQL, etc.) never
 * reaches the client. Falls back to `null` for anything not explicitly handled here, which the
 * generic 500 branch below covers.
 */
function fromDatabaseError(err: unknown): AppError | null {
  if (!(err instanceof QueryFailedError)) {
    return null;
  }
  const code = (err.driverError as { code?: string } | undefined)?.code;
  switch (code) {
    case MYSQL_DUPLICATE_ENTRY:
      return new AppError('CONFLICT', 'A record with the same unique value already exists', 409);
    case MYSQL_FK_NO_REFERENCED_ROW:
    case MYSQL_FK_ROW_IS_REFERENCED:
      return new AppError('VALIDATION_ERROR', 'The referenced record does not exist', 400);
    default:
      return null;
  }
}

// Centralized Express error handler. Never leaks raw database/internal errors
// to the client — only AppError instances (including database errors translated above)
// expose their message/code directly.
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  const appError = err instanceof AppError ? err : fromDatabaseError(err);

  if (appError) {
    const body: ErrorResponseBody = {
      success: false,
      error: {
        code: appError.code,
        message: appError.message,
        ...(appError.details ? { details: appError.details } : {}),
      },
    };
    res.status(appError.statusCode).json(body);
    return;
  }

  console.error('Unexpected error:', err);

  const body: ErrorResponseBody = {
    success: false,
    error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' },
  };
  res.status(500).json(body);
}

export function notFoundHandler(req: Request, res: Response): void {
  const body: ErrorResponseBody = {
    success: false,
    error: { code: 'NOT_FOUND', message: `Route not found: ${req.method} ${req.originalUrl}` },
  };
  res.status(404).json(body);
}
