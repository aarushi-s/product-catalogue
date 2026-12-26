import { useEffect, useRef, useState, type FormEvent } from 'react';
import { enquirySchema, fieldErrors, type Product } from '../../shared/contracts';
import { api, type ApiRequestError } from '../api/client';
import { formatPrice } from '../format';
import { EnquiryThanks } from './EnquiryThanks';
import { FormField } from './FormField';

interface Problem {
  /** About the enquiry as a whole. */
  message?: string;
  fields: Record<string, string>;
}

export function EnquiryForm({ product }: { product: Product }) {
  const [isSending, setIsSending] = useState(false);
  const [problem, setProblem] = useState<Problem>();
  const [sent, setSent] = useState<{ reference: string; email: string }>();
  const heading = useRef<HTMLHeadingElement>(null);
  const form = useRef<HTMLFormElement>(null);

  // Opening the form brings it into view and tells screen readers what it is.
  useEffect(() => heading.current?.focus(), []);

  // After a failed attempt, go to the first field to fix, or else to the message.
  useEffect(() => {
    if (!problem) return;
    const target =
      form.current?.querySelector<HTMLElement>('[aria-invalid="true"]') ??
      form.current?.querySelector<HTMLElement>('[role="alert"]');
    target?.focus();
  }, [problem]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSending) return;

    // The browser keeps the typed values, so a failed attempt loses nothing.
    const values = new FormData(event.currentTarget);
    const text = (name: string) => String(values.get(name) ?? '').trim();
    const enquiry = enquirySchema.safeParse({
      productId: product.id,
      name: text('name'),
      email: text('email'),
      phone: text('phone') || undefined,
      message: text('message') || undefined,
    });
    if (!enquiry.success) {
      setProblem({ fields: fieldErrors(enquiry.error) });
      return;
    }

    setProblem(undefined);
    setIsSending(true);
    try {
      const { reference } = await api.sendEnquiry(enquiry.data);
      setSent({ reference, email: enquiry.data.email });
    } catch (error) {
      const { message, fields } = error as ApiRequestError;
      setProblem({ message, fields });
    } finally {
      setIsSending(false);
    }
  }

  if (sent) return <EnquiryThanks product={product} {...sent} />;

  return (
    <form
      ref={form}
      onSubmit={submit}
      // We show our own messages, which match the server's.
      noValidate
      className="max-w-2xl rounded-card border border-line bg-surface p-5 sm:p-8"
    >
      <h2 ref={heading} tabIndex={-1} className="text-section font-semibold outline-none">
        Enquire about this product
      </h2>
      <p className="mt-1 mb-6 break-words text-muted">
        {product.title}, {formatPrice(product.price)}
      </p>

      {problem?.message && (
        <p
          role="alert"
          tabIndex={-1}
          className="mb-6 rounded-control border border-danger p-3 text-danger outline-none"
        >
          {problem.message}
        </p>
      )}

      {/* Disabling the fieldset locks every field and the button while sending. */}
      <fieldset disabled={isSending} className="grid gap-5 sm:grid-cols-2">
        <FormField label="Name" name="name" autoComplete="name" required error={problem?.fields.name} />
        <FormField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          error={problem?.fields.email}
        />
        <FormField
          label="Phone (optional)"
          name="phone"
          type="tel"
          autoComplete="tel"
          error={problem?.fields.phone}
        />
        <div className="sm:col-span-2">
          <FormField label="Message (optional)" name="message" multiline error={problem?.fields.message} />
        </div>
        <div className="sm:col-span-2">
          <button type="submit" className="button w-full sm:w-auto">
            {isSending ? 'Sending…' : 'Send enquiry'}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
