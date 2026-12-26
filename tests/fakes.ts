import type { Category, Product } from '../shared/contracts';
import { createApp, type AppOptions } from '../server/app';
import type { ProductImage, ProductProvider } from '../server/providers/product/ProductProvider';
import { CatalogueService } from '../server/services/catalogueService';

export const audio: Category = { slug: 'audio', name: 'audio' };
export const mensClothing: Category = { slug: 'mens-clothing', name: "men's clothing" };

export function makeProduct(id: string, overrides: Partial<Product> = {}): Product {
  return {
    id,
    title: `Product ${id}`,
    description: 'A product.',
    imageUrl: `/api/products/${id}/image`,
    price: { amount: 10, currency: 'USD' },
    category: audio,
    rating: { average: 3, count: 10 },
    ...overrides,
  };
}

/** A product source held in memory. It also shows that the source can be swapped. */
export class FakeProductProvider implements ProductProvider {
  /** Set this to make every call fail. */
  failure?: Error;

  constructor(
    private readonly products: readonly Product[] = [],
    private readonly categories: readonly Category[] = [audio, mensClothing],
    private readonly images: Record<string, ProductImage> = {},
  ) {}

  listProducts = () => this.respond(this.products);
  getProduct = (id: string) => this.respond(this.products.find((p) => p.id === id));
  listCategories = () => this.respond(this.categories);
  getProductImage = (id: string) => this.respond(this.images[id]);

  private async respond<T>(value: T): Promise<T> {
    if (this.failure) throw this.failure;
    return value;
  }
}

interface TestAppOptions extends Partial<Omit<AppOptions, 'catalogue'>> {
  products?: ProductProvider;
  featuredIds?: readonly string[];
}

export function makeApp({
  products = new FakeProductProvider(),
  featuredIds = [],
  ...options
}: TestAppOptions = {}) {
  return createApp({
    catalogue: new CatalogueService(products, featuredIds),
    isProduction: false,
    ...options,
  });
}
