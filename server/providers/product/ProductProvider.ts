import type { Category, Product } from '../../../shared/contracts';

export interface ProductImage {
  contentType: string;
  data: Uint8Array;
}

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
  /** Resolves to undefined when the product or its image does not exist. */
  getProductImage(id: string): Promise<ProductImage | undefined>;
}
