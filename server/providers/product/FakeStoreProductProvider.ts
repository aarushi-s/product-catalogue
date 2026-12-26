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
import type { ProductImage, ProductProvider } from './ProductProvider';

export interface FakeStoreOptions {
  baseUrl: string;
  timeoutMs: number;
  cache: CacheOptions;
  imageCache: CacheOptions;
}

// Fake Store gives no currency. We assume US dollars (see DECISIONS.md).
const CURRENCY = 'USD';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
// SVG is left out on purpose: it can contain scripts, and we serve images from our own origin.
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif'];

/** Fake Store's own product shape, which must not leave this file. */
const externalProductSchema = z.object({
  id: z.number().int().positive(),
  title: z.string(),
  price: z.number(),
  description: z.string(),
  category: z.string(),
  rating: z.object({ rate: z.number(), count: z.number() }),
});

const toProduct = (p: z.infer<typeof externalProductSchema>): Product => ({
  id: String(p.id),
  title: p.title.trim(),
  description: p.description.trim(),
  imageUrl: productImagePath(String(p.id)),
  price: { amount: p.price, currency: CURRENCY },
  category: toCategory(p.category),
  rating: { average: p.rating.rate, count: p.rating.count },
});

// Validated on the way in and again on the way out, so a value our contract does not
// allow (such as a negative price) counts as a malformed product.
const productFromExternal = externalProductSchema.transform(toProduct).pipe(productSchema);

/** A product plus the source address of its image, which must not leave this file. */
const listedProductSchema = z.object({ product: productSchema, imageSource: z.string() });
type ListedProduct = z.infer<typeof listedProductSchema>;

const listedProductFromExternal = externalProductSchema
  // A bad image address costs the product its picture, not its place in the catalogue.
  .extend({ image: z.string().catch('') })
  .transform((p) => ({ product: toProduct(p), imageSource: p.image }))
  .pipe(listedProductSchema);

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
  private readonly lists: MemoryCache<readonly ListedProduct[]>;
  private readonly products: MemoryCache<Product | undefined>;
  private readonly categories: MemoryCache<readonly Category[]>;
  private readonly images: MemoryCache<ProductImage | undefined>;

  constructor(private readonly options: FakeStoreOptions) {
    this.lists = new MemoryCache(options.cache);
    this.products = new MemoryCache(options.cache);
    this.categories = new MemoryCache(options.cache);
    this.images = new MemoryCache(options.imageCache);
  }

  async listProducts(): Promise<readonly Product[]> {
    return (await this.loadList()).map((item) => item.product);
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

  async getProductImage(id: string): Promise<ProductImage | undefined> {
    const item = (await this.loadList()).find(({ product }) => product.id === id);
    if (!item) return undefined;

    if (!this.isOnSourceHost(item.imageSource)) {
      console.warn(`Fake Store: refused the image address of product ${id}`);
      return undefined;
    }
    return this.images.getOrLoad(id, () => this.request(item.imageSource, readImage));
  }

  private loadList(): Promise<readonly ListedProduct[]> {
    return this.lists.getOrLoad('all', async () =>
      parseList(listedProductFromExternal, await this.fetchJson('/products')),
    );
  }

  /** The address comes from outside data, so it must match the configured scheme, host and port. */
  private isOnSourceHost(address: string): boolean {
    return URL.canParse(address) && new URL(address).origin === new URL(this.options.baseUrl).origin;
  }

  private fetchJson(path: string): Promise<unknown> {
    return this.request(`${this.options.baseUrl.replace(/\/+$/, '')}${path}`, async (response) => {
      // Fake Store answers an unknown product with 200 and an empty body.
      const text = await response.text();
      return text.trim() === '' ? undefined : (JSON.parse(text) as unknown);
    });
  }

  /** Every call to Fake Store goes through here. Resolves to undefined on a 404. */
  private async request<T>(
    url: string,
    read: (response: Response) => Promise<T>,
  ): Promise<T | undefined> {
    try {
      const response = await fetch(url, {
        // Also covers reading the body, so a stalled response cannot hang a request.
        signal: AbortSignal.timeout(this.options.timeoutMs),
        // A redirect could lead to a host we did not check.
        redirect: 'error',
      });
      if (response.status === 404) return undefined;
      if (!response.ok) throw new Error(`Fake Store returned HTTP ${response.status} for ${url}`);
      return await read(response);
    } catch (cause) {
      throw unavailable(cause);
    }
  }
}

async function readImage(response: Response): Promise<ProductImage> {
  const contentType = response.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() ?? '';
  if (!IMAGE_TYPES.includes(contentType)) {
    throw new Error(`Unexpected image type "${contentType}"`);
  }

  // Counted while reading, because Content-Length can be missing or wrong.
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of response.body ?? []) {
    size += chunk.byteLength;
    if (size > MAX_IMAGE_BYTES) throw new Error('Image is too large');
    chunks.push(chunk);
  }
  return { contentType, data: Buffer.concat(chunks) };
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
