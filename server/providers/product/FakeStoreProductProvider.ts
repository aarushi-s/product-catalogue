import { z } from 'zod';
import {
  categorySchema,
  productImagePath,
  productSchema,
  type Category,
  type Product,
} from '../../../shared/contracts';
import { MemoryCache, type CacheOptions } from '../../cache';
import { AppError } from '../../errors';
import type { ProductProvider } from './ProductProvider';

export interface FakeStoreOptions {
  baseUrl: string;
  timeoutMs: number;
  cache: CacheOptions;
}

// Fake Store gives no currency. We assume US dollars (see DECISIONS.md).
const CURRENCY = 'USD';

/** Fake Store's own product shape, which must not leave this file. */
const externalProductSchema = z.object({
  id: z.number().int().positive(),
  title: z.string(),
  price: z.number(),
  description: z.string(),
  category: z.string(),
  rating: z.object({ rate: z.number(), count: z.number() }),
});

// Validated on the way in and again on the way out, so a value our contract does not
// allow (such as a negative price) counts as a malformed product.
const productFromExternal = externalProductSchema
  .transform(
    (p): Product => ({
      id: String(p.id),
      title: p.title.trim(),
      description: p.description.trim(),
      imageUrl: productImagePath(String(p.id)),
      price: { amount: p.price, currency: CURRENCY },
      category: toCategory(p.category),
      rating: { average: p.rating.rate, count: p.rating.count },
    }),
  )
  .pipe(productSchema);

const categoryFromExternal = z.string().transform(toCategory).pipe(categorySchema);

/** "men's clothing" becomes { slug: "mens-clothing", name: "men's clothing" }. */
function toCategory(externalName: string): Category {
  const name = externalName.trim();
  const slug = name
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return { slug, name };
}

export class FakeStoreProductProvider implements ProductProvider {
  private readonly lists: MemoryCache<readonly Product[]>;
  private readonly products: MemoryCache<Product | undefined>;
  private readonly categories: MemoryCache<readonly Category[]>;

  constructor(private readonly options: FakeStoreOptions) {
    this.lists = new MemoryCache(options.cache);
    this.products = new MemoryCache(options.cache);
    this.categories = new MemoryCache(options.cache);
  }

  listProducts(): Promise<readonly Product[]> {
    return this.lists.getOrLoad('all', async () =>
      parseList(productFromExternal, await this.fetchJson('/products')),
    );
  }

  async getProduct(id: string): Promise<Product | undefined> {
    // Fake Store IDs are whole numbers. Without this check, "categories" would call
    // /products/categories, which is a different endpoint.
    if (!/^[1-9]\d{0,8}$/.test(id)) return undefined;

    return this.products.getOrLoad(id, async () => {
      const body = await this.fetchJson(`/products/${id}`);
      if (body === undefined || body === null) return undefined;

      const result = productFromExternal.safeParse(body);
      if (!result.success) throw unavailable(result.error);
      return result.data;
    });
  }

  listCategories(): Promise<readonly Category[]> {
    return this.categories.getOrLoad('all', async () =>
      parseList(categoryFromExternal, await this.fetchJson('/products/categories')),
    );
  }

  /** Returns undefined when Fake Store has nothing at this path. */
  private async fetchJson(path: string): Promise<unknown> {
    try {
      const response = await fetch(`${this.options.baseUrl.replace(/\/+$/, '')}${path}`, {
        // Also covers reading the body, so a stalled response cannot hang a request.
        signal: AbortSignal.timeout(this.options.timeoutMs),
        redirect: 'error',
      });
      if (response.status === 404) return undefined;
      if (!response.ok) throw new Error(`Fake Store returned HTTP ${response.status} for ${path}`);

      // Fake Store answers an unknown product with 200 and an empty body.
      const text = await response.text();
      return text.trim() === '' ? undefined : JSON.parse(text);
    } catch (cause) {
      throw unavailable(cause);
    }
  }
}

/**
 * Leaves out malformed items, so one bad product does not take down the catalogue.
 * Fails if the response is not a list or if nothing in it is usable.
 */
function parseList<T>(itemSchema: z.ZodType<T>, body: unknown): T[] {
  if (!Array.isArray(body)) throw unavailable(new Error('Fake Store did not return a list'));

  const valid = body.flatMap((item) => {
    const result = itemSchema.safeParse(item);
    return result.success ? [result.data] : [];
  });

  const skipped = body.length - valid.length;
  if (skipped > 0 && valid.length === 0) {
    throw unavailable(new Error('Fake Store returned no usable items'));
  }
  if (skipped > 0) console.warn(`Fake Store: skipped ${skipped} malformed item(s)`);
  return valid;
}

function unavailable(cause: unknown): AppError {
  return new AppError(
    'CATALOGUE_UNAVAILABLE',
    'The catalogue is temporarily unavailable. Please try again shortly.',
    { cause },
  );
}
