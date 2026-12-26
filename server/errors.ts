import type { ErrorRequestHandler, RequestHandler } from 'express';
import type { z } from 'zod';
import type { ApiError, ErrorCode } from '../shared/contracts';

const STATUS: Record<ErrorCode, number> = {
  VALIDATION_FAILED: 400,
  BAD_REQUEST: 400,
  NOT_FOUND: 404,
  PAYLOAD_TOO_LARGE: 413,
  RATE_LIMITED: 429,
  INTERNAL_ERROR: 500,
  EMAIL_FAILED: 502,
  CATALOGUE_UNAVAILABLE: 503,
};

/**
 * An expected failure. `message` is safe to show to customers; put the technical
 * reason in `cause`, which is for logs only.
 */
export class AppError extends Error {
  override readonly name = 'AppError';
  readonly fields?: Record<string, string>;

  constructor(
    readonly code: ErrorCode,
    message: string,
    options?: { cause?: unknown; fields?: Record<string, string> },
  ) {
    super(message, options);
    this.fields = options?.fields;
  }
}

/** Validates one named request value, or throws VALIDATION_FAILED. */
export function parseField<T>(schema: z.ZodType<T>, field: string, value: unknown): T {
  const result = schema.safeParse(value);
  if (result.success) return result.data;

  const message = result.error.issues[0]?.message ?? 'Invalid value';
  throw new AppError('VALIDATION_FAILED', 'The request is not valid.', {
    fields: { [field]: message },
  });
}

/** Validates an object such as a form, reporting the first problem with each field. */
export function parseInput<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (result.success) return result.data;

  const fields: Record<string, string> = {};
  for (const { path, message } of result.error.issues) {
    if (path.length > 0) fields[String(path[0])] ??= message;
  }
  throw new AppError('VALIDATION_FAILED', 'Please check the details you entered.', { fields });
}

export const apiNotFound: RequestHandler = () => {
  throw new AppError('NOT_FOUND', 'There is nothing at this address.');
};

/** Turns every error into the shared format. Express recognises it by its four parameters. */
export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error);

  const appError = toAppError(error);
  const status = STATUS[appError.code];
  if (status >= 500) console.error(appError);

  const body: ApiError = {
    error: { code: appError.code, message: appError.message, fields: appError.fields },
  };
  res.status(status).json(body);
};

function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;

  // Express marks its own errors, such as a malformed address or body, with a status.
  const status = (error as { status?: unknown } | null)?.status;
  if (status === 404) return new AppError('NOT_FOUND', 'There is nothing at this address.');
  if (status === 413) return new AppError('PAYLOAD_TOO_LARGE', 'The request is too large.');
  if (typeof status === 'number' && status >= 400 && status < 500) {
    return new AppError('BAD_REQUEST', 'The request could not be understood.');
  }
  return new AppError('INTERNAL_ERROR', 'Something went wrong. Please try again.', { cause: error });
}
