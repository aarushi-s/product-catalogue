import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiErrorSchema } from '../../shared/contracts';
import { AppError } from '../../server/errors';
import { audio, FakeProductProvider, makeApp, makeProduct, mensClothing } from '../fakes';

const jacket = makeProduct('1', { title: 'Rain Jacket', category: mensClothing });
const speaker = makeProduct('2', { title: 'Speaker' });
const png = new Uint8Array([137, 80, 78, 71]);

let provider: FakeProductProvider;
const get = (path: string) =>
  request(makeApp({ products: provider, featuredIds: ['2', '1'] })).get(path);

beforeEach(() => {
  provider = new FakeProductProvider([jacket, speaker], [audio, mensClothing], {
    '1': { contentType: 'image/png', data: png },
  });
});
afterEach(() => void vi.restoreAllMocks());

describe('successful requests', () => {
  it.each([
    ['/api/products', { items: [jacket, speaker] }],
    ['/api/products?q=jacket', { items: [jacket] }],
    ['/api/products?q=nothing', { items: [] }],
    ['/api/products/featured', { items: [speaker, jacket] }],
    ['/api/products/1', jacket],
    ['/api/categories', { items: [audio, mensClothing] }],
    ['/api/categories/audio', { category: audio, topRated: [speaker], others: [] }],
  ])('GET %s', async (path, expected) => {
    const res = await get(path);
    expect(res.status).toBe(200);
    expect(res.body).toEqual(expected);
  });

  it('serves a product image that browsers can cache but not reinterpret', async () => {
    const res = await get('/api/products/1/image');

    expect(res.status).toBe(200);
    expect([...res.body]).toEqual([...png]);
    expect(res.headers).toMatchObject({
      'content-type': 'image/png',
      'cache-control': 'public, max-age=3600',
      'x-content-type-options': 'nosniff',
    });
  });
});

describe('errors', () => {
  it.each([
    ['a missing product', '/api/products/999', 404, 'NOT_FOUND'],
    ['a missing image', '/api/products/2/image', 404, 'NOT_FOUND'],
    ['an unknown category', '/api/categories/toys', 404, 'NOT_FOUND'],
    ['an unknown address', '/api/nope', 404, 'NOT_FOUND'],
    ['an invalid product ID', '/api/products/a.b', 400, 'VALIDATION_FAILED'],
    ['a path in place of an ID', '/api/products/..%2Fusers', 400, 'VALIDATION_FAILED'],
    ['a URL in place of an image ID', '/api/products/http%3A%2F%2Fevil.test/image', 400, 'VALIDATION_FAILED'],
    ['an invalid category', '/api/categories/Bad_Slug', 400, 'VALIDATION_FAILED'],
    ['a blank search', '/api/products?q=%20', 400, 'VALIDATION_FAILED'],
    ['a repeated search term', '/api/products?q=a&q=b', 400, 'VALIDATION_FAILED'],
    ['a long search term', `/api/products?q=${'a'.repeat(101)}`, 400, 'VALIDATION_FAILED'],
    ['a malformed address', '/api/products/%E0%A4%A', 400, 'BAD_REQUEST'],
  ])('%s', async (_case, path, status, code) => {
    const res = await get(path);
    expect(res.status).toBe(status);
    expect(apiErrorSchema.parse(res.body).error.code).toBe(code);
  });

  it('names the field that failed validation', async () => {
    const res = await get('/api/products?q=');
    expect(res.body.error.fields).toEqual({ q: 'Enter a search term' });
  });

  it.each([
    '/api/products',
    '/api/products?q=jacket',
    '/api/products/featured',
    '/api/products/1',
    '/api/products/1/image',
    '/api/categories',
    '/api/categories/audio',
  ])('returns 503 for %s when the source is down', async (path) => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    provider.failure = new AppError('CATALOGUE_UNAVAILABLE', 'Try again shortly.', {
      cause: new Error('HTTP 500 from source'),
    });

    const res = await get(path);
    expect(res.status).toBe(503);
    expect(res.body).toEqual({
      error: { code: 'CATALOGUE_UNAVAILABLE', message: 'Try again shortly.' },
    });
  });

  it('logs an unexpected error but does not reveal it', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    provider.failure = new TypeError('secret internal detail');

    const res = await get('/api/products');
    expect(res.status).toBe(500);
    expect(apiErrorSchema.parse(res.body).error.code).toBe('INTERNAL_ERROR');
    expect(JSON.stringify(res.body)).not.toContain('secret');
    expect(log).toHaveBeenCalled();
  });
});
