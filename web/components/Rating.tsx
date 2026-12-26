import type { Product } from '../../shared/contracts';

export function Rating({ average, count }: Product['rating']) {
  return (
    <span className="text-sm text-muted">
      <span aria-hidden="true">
        <span className="text-rating">★</span> {average.toFixed(1)} ({count})
      </span>
      <span className="sr-only">
        Rated {average.toFixed(1)} out of 5 from {count} reviews
      </span>
    </span>
  );
}
