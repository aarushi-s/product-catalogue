import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { Product } from '../../shared/contracts';
import { api } from '../api/client';
import { useApi } from '../api/useApi';
import { EnquiryForm } from '../components/EnquiryForm';
import { Loadable } from '../components/Loadable';
import { ProductImage } from '../components/ProductImage';
import { Rating } from '../components/Rating';
import { formatCategory, formatPrice } from '../format';
import { usePageTitle } from '../usePageTitle';
import { NotFoundPage } from './NotFoundPage';

export function ProductPage() {
  const { id = '' } = useParams();
  const product = useApi(`product:${id}`, (signal) => api.getProduct(id, signal));
  usePageTitle(product.status === 'success' ? product.data.title : 'Product');

  return (
    <Loadable request={product} notFound={<NotFoundPage />}>
      {(data) => <ProductDetails key={data.id} product={data} />}
    </Loadable>
  );
}

function ProductDetails({ product }: { product: Product }) {
  const [isEnquiring, setIsEnquiring] = useState(false);

  return (
    <>
      <article className="grid gap-8 md:grid-cols-2 md:gap-12">
        <div className="overflow-hidden rounded-card border border-line">
          <ProductImage src={product.imageUrl} alt={product.title} />
        </div>
        <div>
          <Link
            to={`/categories/${product.category.slug}`}
            className="text-sm font-medium text-brand underline"
          >
            {formatCategory(product.category.name)}
          </Link>
          <h1 className="mt-2 mb-3 text-title font-semibold break-words">{product.title}</h1>
          <Rating {...product.rating} />
          <p className="my-5 text-title font-semibold">{formatPrice(product.price)}</p>
          <p className="mb-8 max-w-prose leading-relaxed break-words">{product.description}</p>
          {!isEnquiring && (
            <button type="button" className="button" onClick={() => setIsEnquiring(true)}>
              Enquire
            </button>
          )}
        </div>
      </article>
      {isEnquiring && (
        <section aria-label="Enquiry" className="mt-10">
          <EnquiryForm product={product} />
        </section>
      )}
    </>
  );
}
