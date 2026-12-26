import { Link } from 'react-router-dom';
import { usePageTitle } from '../usePageTitle';

export function NotFoundPage() {
  usePageTitle('Page not found');

  return (
    <div className="py-12 text-center">
      <h1 className="text-title font-semibold">We could not find that</h1>
      <p className="mt-3 mb-6 text-muted">It may have been removed, or the address may be wrong.</p>
      <Link to="/" className="button">
        See top rated products
      </Link>
    </div>
  );
}
