import { Prisma } from '@prisma/client';
import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/AppError';

interface ErrorResponseBody {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

/**
 * Translates known Prisma error codes into a safe, user-facing AppError so a raw database
 * error (table/column names, SQL, etc.) never reaches the client. Falls back to `null` for
 * anything not explicitly handled here, which the generic 500 branch below covers.
 */
function fromPrismaError(err: unknown): AppError | null {
  if (!(err instanceof Prisma.PrismaClientKnownRequestError)) {
    return null;
  }
  switch (err.code) {
    case 'P2002':
      return new AppError('CONFLICT', 'A record with the same unique value already exists', 409);
    case 'P2025':
      return new AppError('NOT_FOUND', 'The requested record was not found', 404);
    case 'P2003':
      return new AppError('VALIDATION_ERROR', 'The referenced record does not exist', 400);
    default:
      return null;
  }
}

// Centralized Express error handler. Never leaks raw database/internal errors
// to the client — only AppError instances (including Prisma errors translated above)
// expose their message/code directly.
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
): void {
  const appError = err instanceof AppError ? err : fromPrismaError(err);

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
