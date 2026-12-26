import { useSearchParams } from 'react-router-dom';
import { searchTermSchema } from '../../shared/contracts';
import { api } from '../api/client';
import { useApi } from '../api/useApi';
import { Loadable } from '../components/Loadable';
import { ProductGrid } from '../components/ProductGrid';
import { StatusMessage } from '../components/StatusMessage';
import { usePageTitle } from '../usePageTitle';

export function SearchPage() {
  const [params] = useSearchParams();
  const term = searchTermSchema.safeParse(params.get('q') ?? '');
  usePageTitle('Search');

  return (
    <>
      <h1 className="mb-6 text-title font-semibold">Search</h1>
      {term.success ? (
        <SearchResults term={term.data} />
      ) : (
        <StatusMessage title={term.error.issues[0]?.message ?? 'Enter a search term'} />
      )}
    </>
  );
}

function SearchResults({ term }: { term: string }) {
  const results = useApi(`search:${term}`, (signal) => api.search(term, signal));

  return (
    <Loadable request={results}>
      {({ items }) =>
        items.length > 0 ? (
          <>
            <p role="status" className="mb-6 break-words text-muted">
              {items.length} {items.length === 1 ? 'product matches' : 'products match'} “{term}”
            </p>
            <ProductGrid label="Search results" products={items} />
          </>
        ) : (
          <StatusMessage title="No products found">
            <p className="break-words">Nothing matches “{term}”. Try fewer or different words.</p>
          </StatusMessage>
        )
      }
    </Loadable>
  );
}
