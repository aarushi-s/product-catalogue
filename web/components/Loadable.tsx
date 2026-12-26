import type { ReactNode } from 'react';
import type { ApiRequest } from '../api/useApi';
import { StatusMessage } from './StatusMessage';

interface LoadableProps<T> {
  request: ApiRequest<T>;
  /** Shown when the address is for something that does not exist. */
  notFound?: ReactNode;
  children: (data: T) => ReactNode;
}

/** Shows the loading or error state of a request, or its data once loaded. */
export function Loadable<T>({ request, notFound, children }: LoadableProps<T>) {
  if (request.status === 'loading') return <StatusMessage title="Loading…" />;
  if (request.status === 'success') return children(request.data);

  // An ID or category the API refuses as invalid is, to a customer, simply not there.
  const { code, message } = request.error;
  if (notFound && (code === 'NOT_FOUND' || code === 'VALIDATION_FAILED')) return notFound;

  return (
    <StatusMessage title="Something went wrong" isError>
      <p>{message}</p>
      <button type="button" className="button" onClick={request.retry}>
        Try again
      </button>
    </StatusMessage>
  );
}
