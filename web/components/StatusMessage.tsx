import type { ReactNode } from 'react';

interface StatusMessageProps {
  title: string;
  /** Errors interrupt a screen reader. Other messages wait their turn. */
  isError?: boolean;
  children?: ReactNode;
}

/** Loading, empty and error messages. */
export function StatusMessage({ title, isError = false, children }: StatusMessageProps) {
  return (
    <div
      role={isError ? 'alert' : 'status'}
      className="rounded-card border border-line bg-surface px-6 py-12 text-center"
    >
      <p className={`text-section font-medium ${isError ? 'text-danger' : ''}`}>{title}</p>
      {children && <div className="mt-3 space-y-5 text-muted">{children}</div>}
    </div>
  );
}
