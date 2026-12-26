import { inspect } from 'node:util';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiErrorSchema } from '../../shared/contracts';
import { AppError } from '../../server/errors';
import { FakeEmailProvider, FakeProductProvider, makeApp, makeProduct } from '../fakes';

const enquiry = { productId: '1', name: 'Sam Lee', email: 'sam@example.com' };

let email: FakeEmailProvider;
let products: FakeProductProvider;
const post = (body: object, app = makeApp({ products, email })) =>
  request(app).post('/api/enquiries').send(body);

beforeEach(() => {
  vi.spyOn(console, 'info').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  email = new FakeEmailProvider();
  products = new FakeProductProvider([makeProduct('1')]);
});
afterEach(() => void vi.restoreAllMocks());

describe('POST /api/enquiries', () => {
  it('returns 201 with the reference used in the email', async () => {
    const res = await post({ ...enquiry, phone: '020 7946 0000', message: 'Hello' });

    expect(res.status).toBe(201);
    expect(email.sent).toHaveLength(1);
    expect(email.sent[0]?.subject).toContain(res.body.reference);
  });

  it('reports every missing required field', async () => {
    const res = await post({});

    expect(res.status).toBe(400);
    expect(res.body.error).toMatchObject({
      code: 'VALIDATION_FAILED',
      fields: {
        productId: 'Invalid product ID',
        name: 'Enter your name',
        email: 'Enter your email',
      },
    });
    expect(email.sent).toEqual([]);
  });

  it.each([
    ['email', 'not-an-email'],
    ['email', 'sam@example.com\r\nBcc: victim@example.com'],
    ['email', 'sam@example.com, victim@example.com'],
    ['name', 'Sam\r\nBcc: victim@example.com'],
    ['phone', 'call me'],
    ['productId', '../1'],
    ['message', 'x'.repeat(2001)],
  ])('refuses a bad %s and sends nothing', async (field, value) => {
    const res = await post({ ...enquiry, [field]: value });

    expect(res.status).toBe(400);
    expect(Object.keys(res.body.error.fields)).toEqual([field]);
    expect(email.sent).toEqual([]);
  });

  it('returns 404 for a product that does not exist, and sends nothing', async () => {
    const res = await post({ ...enquiry, productId: '999' });

    expect(res.status).toBe(404);
    expect(apiErrorSchema.parse(res.body).error.code).toBe('NOT_FOUND');
    expect(email.sent).toEqual([]);
  });

  it('returns 503 when the catalogue is unavailable, and sends nothing', async () => {
    products.failure = new AppError('CATALOGUE_UNAVAILABLE', 'Try again shortly.');
    const res = await post(enquiry);

    expect(res.status).toBe(503);
    expect(apiErrorSchema.parse(res.body).error.code).toBe('CATALOGUE_UNAVAILABLE');
    expect(email.sent).toEqual([]);
  });

  it('returns 502 without a reference when the email fails, and reveals nothing', async () => {
    email.failure = new Error('535 login failed for smtp-user at mail.internal');
    const res = await post(enquiry);

    expect(res.status).toBe(502);
    expect(res.body).toEqual({
      error: {
        code: 'EMAIL_FAILED',
        message: 'We could not send your enquiry. Please try again shortly.',
      },
    });
    // The cause is logged for us, without the customer's details.
    const logged = inspect(vi.mocked(console.error).mock.calls, { depth: null });
    expect(logged).toContain('535');
    expect(logged).not.toMatch(/Sam Lee|sam@example/);
  });

  it('returns 400 for malformed JSON and 413 for a body that is too large', async () => {
    const malformed = await request(makeApp({ products, email }))
      .post('/api/enquiries')
      .set('Content-Type', 'application/json')
      .send('{"name":');
    expect(malformed.status).toBe(400);
    expect(malformed.body.error.code).toBe('BAD_REQUEST');

    const large = await post({ ...enquiry, message: 'x'.repeat(20_000) });
    expect(large.status).toBe(413);
    expect(large.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });

  it('refuses a body that is not JSON', async () => {
    const res = await request(makeApp({ products, email }))
      .post('/api/enquiries')
      .type('form')
      .send(enquiry);
    expect(res.status).toBe(400);
    expect(email.sent).toEqual([]);
  });
});

describe('rate limiting', () => {
  const enquiryRateLimit = { windowMs: 60_000, max: 2 };

  it('returns 429 after the limit, says when to retry, and leaves browsing alone', async () => {
    const app = makeApp({ products, email, enquiryRateLimit });
    await post(enquiry, app);
    await post({}, app); // Failed attempts count too.
    const blocked = await post(enquiry, app);

    expect(blocked.status).toBe(429);
    expect(apiErrorSchema.parse(blocked.body).error.code).toBe('RATE_LIMITED');
    expect(Number(blocked.headers['retry-after'])).toBeGreaterThan(0);
    expect(email.sent).toHaveLength(1);
    expect((await request(app).get('/api/products')).status).toBe(200);
  });

  it('counts customers separately only when told to trust the proxy', async () => {
    const statuses = async (trustedProxies: number) => {
      const app = makeApp({ products, email, enquiryRateLimit, trustedProxies });
      const results: number[] = [];
      for (const ip of ['203.0.113.1', '203.0.113.2', '203.0.113.3']) {
        results.push((await post(enquiry, app).set('X-Forwarded-For', ip)).status);
      }
      return results;
    };

    expect(await statuses(1)).toEqual([201, 201, 201]);
    // Otherwise anyone could avoid the limit by inventing addresses.
    expect(await statuses(0)).toEqual([201, 201, 429]);
  });
});
