import { NavLink } from 'react-router-dom';
import { api } from '../api/client';
import { useApi } from '../api/useApi';
import { formatCategory } from '../format';

export function CategoryNavigation() {
  const categories = useApi('categories', api.getCategories);

  return (
    <nav aria-label="Categories" className="border-t border-line">
      <div className="mx-auto flex min-h-12 max-w-page flex-wrap items-center gap-x-6 px-4">
        {categories.status === 'error' && (
          <p className="text-sm text-muted">
            Categories could not be loaded.{' '}
            <button type="button" className="cursor-pointer underline" onClick={categories.retry}>
              Reload categories
            </button>
          </p>
        )}
        {categories.status === 'success' &&
          categories.data.items.map(({ slug, name }) => (
            <NavLink
              key={slug}
              to={`/categories/${slug}`}
              className="border-b-2 border-transparent py-3 text-sm font-medium hover:border-line aria-[current=page]:border-brand aria-[current=page]:text-brand"
            >
              {formatCategory(name)}
            </NavLink>
          ))}
      </div>
    </nav>
  );
}
