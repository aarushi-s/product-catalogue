import type { Product } from '../../shared/contracts';
import { ProductTile } from './ProductTile';

interface ProductGridProps {
  /** Describes the list to screen readers. */
  label: string;
  products: readonly Product[];
}

export function ProductGrid({ label, products }: ProductGridProps) {
  return (
    <ul aria-label={label} className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 lg:gap-5">
      {products.map((product) => (
        <li key={product.id}>
          <ProductTile product={product} />
        </li>
      ))}
    </ul>
  );
}
