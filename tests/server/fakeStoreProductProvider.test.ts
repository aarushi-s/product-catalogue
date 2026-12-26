import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeStoreProductProvider } from '../../server/providers/product/FakeStoreProductProvider';

const external = {
  id: 1,
  title: ' Cotton Jacket ',
  price: 55.99,
  description: 'Warm.',
  category: "men's clothing",
  image: 'https://source.test/img/1.png',
  rating: { rate: 4.7, count: 500 },
};

const product = {
  id: '1',
  title: 'Cotton Jacket',
  description: 'Warm.',
  imageUrl: '/api/products/1/image',
  price: { amount: 55.99, currency: 'USD' },
  category: { slug: 'mens-clothing', name: "men's clothing" },
  rating: { average: 4.7, count: 500 },
};

const fetchMock = vi.fn<typeof fetch>();
const unavailable = { name: 'AppError', code: 'CATALOGUE_UNAVAILABLE' };

const respondWith = (body: unknown, status = 200) =>
  fetchMock.mockImplementation(async () => {
    return new Response(typeof body === 'string' ? body : JSON.stringify(body), { status });
  });

const makeProvider = (timeoutMs = 5000) =>
  new FakeStoreProductProvider({
    baseUrl: 'https://source.test/',
    timeoutMs,
    cache: { ttlMs: 60_000, maxEntries: 10 },
  });

beforeEach(() => void vi.stubGlobal('fetch', fetchMock));
afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('listProducts', () => {
  it('fetches products and converts them to our own model', async () => {
    respondWith([external]);

    expect(await makeProvider().listProducts()).toEqual([product]);
    expect(fetchMock.mock.calls[0]?.[0]).toBe('https://source.test/products');
  });

  it('accepts an empty list', async () => {
    respondWith([]);
    expect(await makeProvider().listProducts()).toEqual([]);
  });

  it('skips malformed products and logs how many', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    respondWith([external, { id: 2 }, { ...external, id: 3, price: -1 }]);

    expect(await makeProvider().listProducts()).toEqual([product]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('skipped 2'));
  });

  it.each([
    ['an empty body', ''],
    ['invalid JSON', '<html>'],
    ['something other than a list', { products: [] }],
    ['only malformed products', [{ id: 'x' }]],
  ])('reports the catalogue as unavailable for %s', async (_case, body) => {
    respondWith(body);
    await expect(makeProvider().listProducts()).rejects.toMatchObject(unavailable);
  });
});

describe('getProduct', () => {
  it('fetches one product and converts it', async () => {
    respondWith(external);

    expect(await makeProvider().getProduct('1')).toEqual(product);
    expect(fetchMock.mock.calls[0]?.[0]).toBe('https://source.test/products/1');
  });

  it.each([
    ['200 with an empty body', '', 200],
    ['200 with null', 'null', 200],
    ['404', '', 404],
  ])('returns undefined for a missing product (%s)', async (_case, body, status) => {
    respondWith(body, status);
    expect(await makeProvider().getProduct('999')).toBeUndefined();
  });

  it.each(['categories', '../users', '0', '1.5', ''])(
    'never sends the invalid ID "%s" to the source',
    async (id) => {
      expect(await makeProvider().getProduct(id)).toBeUndefined();
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it('reports a malformed product as unavailable, not missing', async () => {
    respondWith({ ...external, rating: undefined });
    await expect(makeProvider().getProduct('1')).rejects.toMatchObject(unavailable);
  });
});

describe('listCategories', () => {
  it('fetches categories and gives each a URL-friendly slug', async () => {
    respondWith(['electronics', "men's clothing"]);

    expect(await makeProvider().listCategories()).toEqual([
      { slug: 'electronics', name: 'electronics' },
      { slug: 'mens-clothing', name: "men's clothing" },
    ]);
    expect(fetchMock.mock.calls[0]?.[0]).toBe('https://source.test/products/categories');
  });
});

describe('failures', () => {
  it('hides the technical reason from the message but keeps it as the cause', async () => {
    respondWith('secret stack trace', 500);
    const error = await makeProvider().listProducts().catch((e: unknown) => e as Error);

    expect(error).toMatchObject(unavailable);
    expect((error as Error).message).not.toMatch(/500|Fake Store|secret/);
    expect(String((error as Error).cause)).toContain('500');
  });

  it('handles a network failure', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));
    await expect(makeProvider().listProducts()).rejects.toMatchObject(unavailable);
  });

  it('gives up when the source takes too long', async () => {
    fetchMock.mockImplementation(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
        }),
    );

    await expect(makeProvider(20).listProducts()).rejects.toMatchObject({
      ...unavailable,
      cause: { name: 'TimeoutError' },
    });
  });
});

describe('caching', () => {
  it('calls the source once for repeated and simultaneous requests', async () => {
    respondWith([external]);
    const provider = makeProvider();

    await Promise.all([provider.listProducts(), provider.listProducts()]);
    await provider.listProducts();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('does not cache a failure', async () => {
    const provider = makeProvider();
    respondWith('', 500);
    await expect(provider.listProducts()).rejects.toMatchObject(unavailable);

    respondWith([external]);
    expect(await provider.listProducts()).toEqual([product]);
  });
});
