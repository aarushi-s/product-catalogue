import { Link } from 'react-router-dom';
import { brand } from '../brand';
import { CategoryNavigation } from './CategoryNavigation';
import { SearchBar } from './SearchBar';

export function Header() {
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex max-w-page flex-wrap items-center justify-between gap-x-8 gap-y-3 px-4 py-4">
        <Link to="/" className="text-section font-semibold text-brand">
          {brand.name}
        </Link>
        <SearchBar />
      </div>
      <CategoryNavigation />
    </header>
  );
}
