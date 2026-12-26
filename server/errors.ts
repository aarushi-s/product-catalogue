import type { ErrorCode } from '../shared/contracts';

/**
 * An expected failure. `message` is safe to show to customers; put the technical
 * reason in `cause`, which is for logs only.
 */
export class AppError extends Error {
  override readonly name = 'AppError';

  constructor(
    readonly code: ErrorCode,
    message: string,
    options?: { cause?: unknown },
  ) {
    super(message, options);
  }
}
