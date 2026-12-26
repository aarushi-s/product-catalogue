import { useEffect, useState } from 'react';
import type { ApiRequestError } from './client';

type Outcome<T> = { status: 'success'; data: T } | { status: 'error'; error: ApiRequestError };

export type ApiRequest<T> = ({ status: 'loading' } | Outcome<T>) & { retry: () => void };

/**
 * Loads data when a component appears, and again whenever `key` changes.
 * The key must include everything the request depends on, such as a product ID.
 */
export function useApi<T>(key: string, load: (signal: AbortSignal) => Promise<T>): ApiRequest<T> {
  const [attempt, setAttempt] = useState(0);
  const [latest, setLatest] = useState<{ request: string; outcome: Outcome<T> }>();
  const request = `${key}#${attempt}`;

  useEffect(() => {
    const controller = new AbortController();
    // Ignore a reply that arrives after the customer has moved on.
    const finish = (outcome: Outcome<T>) => {
      if (!controller.signal.aborted) setLatest({ request, outcome });
    };
    load(controller.signal).then(
      (data) => finish({ status: 'success', data }),
      (error: ApiRequestError) => finish({ status: 'error', error }),
    );
    return () => controller.abort();
    // `load` is a new function on every render, so `request` decides when to reload.
  }, [request]);

  // Comparing requests means one page's data is never shown under another's address.
  const outcome = latest?.request === request ? latest.outcome : { status: 'loading' as const };
  return { ...outcome, retry: () => setAttempt((n) => n + 1) };
}
