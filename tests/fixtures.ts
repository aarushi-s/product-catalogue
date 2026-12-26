import type { Category, Product } from '../shared/contracts';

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
