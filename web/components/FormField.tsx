import { useId } from 'react';

interface FormFieldProps {
  label: string;
  name: string;
  type?: 'text' | 'email' | 'tel';
  autoComplete?: string;
  required?: boolean;
  multiline?: boolean;
  error?: string;
}

/** A labelled input whose error message is announced with it. */
export function FormField({ label, multiline = false, error, ...input }: FormFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const shared = {
    ...input,
    id,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? errorId : undefined,
  };

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-medium">
        {label}
      </label>
      {multiline ? (
        <textarea {...shared} rows={5} className="field py-2" />
      ) : (
        <input {...shared} className="field" />
      )}
      {error && (
        <p id={errorId} className="mt-1.5 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
