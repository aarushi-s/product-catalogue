import { useParams } from 'react-router-dom';
import { api } from '../api/client';
import { useApi } from '../api/useApi';
import { Loadable } from '../components/Loadable';
import { ProductGrid } from '../components/ProductGrid';
import { StatusMessage } from '../components/StatusMessage';
import { formatCategory } from '../format';
import { usePageTitle } from '../usePageTitle';
import { NotFoundPage } from './NotFoundPage';

export function CategoryPage() {
  const { slug = '' } = useParams();
  const page = useApi(`category:${slug}`, (signal) => api.getCategory(slug, signal));
  usePageTitle(page.status === 'success' ? formatCategory(page.data.category.name) : 'Category');

  return (
    <Loadable request={page} notFound={<NotFoundPage />}>
      {({ category, topRated, others }) => (
        <>
          <h1 className="mb-8 text-title font-semibold">{formatCategory(category.name)}</h1>
          {topRated.length === 0 && others.length === 0 && (
            <StatusMessage title="Nothing in this category yet">
              <p>Please try another category.</p>
            </StatusMessage>
          )}
          {topRated.length > 0 && (
            <section className="mb-10">
              <h2 className="mb-4 text-section font-semibold">Top rated</h2>
              <ProductGrid label="Top rated" products={topRated} />
            </section>
          )}
          {others.length > 0 && (
            <section>
              <h2 className="mb-4 text-section font-semibold">More in this category</h2>
              <ProductGrid label="More in this category" products={others} />
            </section>
          )}
        </>
      )}
    </Loadable>
  );
}
