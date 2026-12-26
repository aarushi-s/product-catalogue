import type { Category, Product } from '../../../shared/contracts';

/**
 * Where products come from. To change the source, write another implementation.
 *
 * Methods reject with an AppError (CATALOGUE_UNAVAILABLE) when the source cannot be
 * used. Lists are readonly because they may be cached and shared between requests.
 */
export interface ProductProvider {
  listProducts(): Promise<readonly Product[]>;
  /** Resolves to undefined when there is no such product. */
  getProduct(id: string): Promise<Product | undefined>;
  listCategories(): Promise<readonly Category[]>;
}
