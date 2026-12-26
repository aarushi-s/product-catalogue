import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { enquirySchema, productIdSchema, searchTermSchema } from '../../shared/contracts';

const enquiry = { productId: '1', name: 'Sam Lee', email: 'sam@example.com' };

it('keeps Zod from generating code, which our CSP blocks in the browser', () => {
  expect(z.config().jitless).toBe(true);
});

describe('productIdSchema', () => {
  it.each(['1', 'sku_42', 'abc-DEF'])('accepts %s', (id) => {
    expect(productIdSchema.safeParse(id).success).toBe(true);
  });

  it.each(['', '../users', 'http://evil.test', '1?x=2', 'a'.repeat(65)])('rejects "%s"', (id) => {
    expect(productIdSchema.safeParse(id).success).toBe(false);
  });
});

describe('searchTermSchema', () => {
  it('trims the term and rejects a blank one', () => {
    expect(searchTermSchema.parse('  jacket ')).toBe('jacket');
    expect(searchTermSchema.safeParse('   ').success).toBe(false);
  });
});

describe('enquirySchema', () => {
  it('needs only a product, name and email', () => {
    expect(enquirySchema.parse(enquiry)).toEqual(enquiry);
  });

  it('accepts a phone number and a message with several lines', () => {
    const full = { ...enquiry, phone: '+44 (0)20 7946-0000', message: 'Hello\nIs this in stock?' };
    expect(enquirySchema.parse(full)).toEqual(full);
  });

  it.each([
    ['name', ' '],
    ['name', 'Sam\r\nBcc: victim@example.com'],
    ['name', 'Sam\u2028Email: fake@example.com'],
    ['name', 'x'.repeat(101)],
    ['email', 'not-an-email'],
    ['email', 'sam@example.com\nBcc: victim@example.com'],
    ['phone', 'call me'],
    ['message', 'x'.repeat(2001)],
  ])('rejects a bad %s', (field, value) => {
    const result = enquirySchema.safeParse({ ...enquiry, [field]: value });
    expect(result.error?.issues[0]?.path).toEqual([field]);
  });
});
