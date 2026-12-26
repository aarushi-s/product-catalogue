import { api } from '../api/client';
import { useApi } from '../api/useApi';
import { brand } from '../brand';
import { Loadable } from '../components/Loadable';
import { ProductGrid } from '../components/ProductGrid';
import { StatusMessage } from '../components/StatusMessage';
import { usePageTitle } from '../usePageTitle';

export function HomePage() {
  usePageTitle();
  const featured = useApi('featured', api.getFeatured);

  return (
    <>
      <h1 className="text-title font-semibold">Top rated products</h1>
      <p className="mt-2 mb-8 text-muted">{brand.strapline}</p>
      <Loadable request={featured}>
        {({ items }) =>
          items.length > 0 ? (
            <ProductGrid label="Top rated products" products={items} />
          ) : (
            <StatusMessage title="No featured products yet">
              <p>Choose a category or search to start browsing.</p>
            </StatusMessage>
          )
        }
      </Loadable>
    </>
  );
}
