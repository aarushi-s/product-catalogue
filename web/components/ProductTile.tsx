import { Link } from 'react-router-dom';
import type { Product } from '../../shared/contracts';
import { formatPrice } from '../format';
import { ProductImage } from './ProductImage';
import { Rating } from './Rating';

export function ProductTile({ product }: { product: Product }) {
  return (
    <Link
      to={`/products/${encodeURIComponent(product.id)}`}
      className="group flex h-full flex-col overflow-hidden rounded-card border border-line bg-surface hover:border-brand"
    >
      <ProductImage src={product.imageUrl} alt="" />
      <span className="flex grow flex-col gap-1 border-t border-line p-4">
        <span className="line-clamp-2 font-medium group-hover:underline">{product.title}</span>
        <Rating {...product.rating} />
        <span className="mt-auto pt-2 font-semibold">{formatPrice(product.price)}</span>
      </span>
    </Link>
  );
}
