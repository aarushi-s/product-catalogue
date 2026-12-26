import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import type { Product } from '../../shared/contracts';
import { formatCategory } from '../format';

interface EnquiryThanksProps {
  product: Product;
  reference: string;
  email: string;
}

export function EnquiryThanks({ product, reference, email }: EnquiryThanksProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);

  return (
    <div className="max-w-2xl rounded-card border border-line bg-surface p-5 break-words sm:p-8">
      <h2 ref={heading} tabIndex={-1} className="text-title font-semibold outline-none">
        Thank you
      </h2>
      <p className="mt-3">
        Your enquiry about {product.title} has been sent. Our sales team will reply to {email}.
      </p>
      <p className="mt-2 mb-6 text-muted">Your reference is {reference}.</p>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
        <Link to="/" className="button">
          Back to the catalogue
        </Link>
        <Link
          to={`/categories/${product.category.slug}`}
          className="font-medium text-brand underline"
        >
          More in {formatCategory(product.category.name)}
        </Link>
      </div>
    </div>
  );
}
