import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EnquiryService } from '../../server/services/enquiryService';
import { FakeEmailProvider, FakeProductProvider, makeProduct, SALES_INBOX } from '../fakes';

const enquiry = { productId: '1', name: 'Sam Lee', email: 'sam@example.com' };
const jacket = makeProduct('1', { title: 'Rain\n Jacket', price: { amount: 55.9, currency: 'USD' } });

let email: FakeEmailProvider;
let service: EnquiryService;

beforeEach(() => {
  vi.spyOn(console, 'info').mockImplementation(() => {});
  email = new FakeEmailProvider();
  service = new EnquiryService(new FakeProductProvider([jacket]), email, SALES_INBOX);
});
afterEach(() => void vi.restoreAllMocks());

describe('EnquiryService', () => {
  it('emails the sales inbox with the customer and product details', async () => {
    const { reference } = await service.submit({
      ...enquiry,
      phone: '020 7946 0000',
      message: 'Is it in stock?\nThanks',
    });

    expect(email.sent).toEqual([
      {
        to: SALES_INBOX,
        replyTo: { name: 'Sam Lee', address: 'sam@example.com' },
        subject: `Product enquiry: Rain Jacket (${reference})`,
        text: [
          `Reference: ${reference}`,
          '',
          'Product: Rain Jacket',
          'Product ID: 1',
          'Price: 55.90 USD',
          '',
          'Name: Sam Lee',
          'Email: sam@example.com',
          'Phone: 020 7946 0000',
          '',
          'Message:',
          'Is it in stock?\nThanks',
        ].join('\n'),
      },
    ]);
  });

  it('says so when the optional details are missing', async () => {
    await service.submit(enquiry);
    expect(email.sent[0]?.text).toContain('Phone: Not given');
    expect(email.sent[0]?.text).toMatch(/Message:\nNone$/);
  });

  it('gives every enquiry its own reference', async () => {
    const receipts = await Promise.all(Array.from({ length: 50 }, () => service.submit(enquiry)));
    expect(receipts[0]?.reference).toMatch(/^ENQ-[0-9A-F]{12}$/);
    expect(new Set(receipts.map((r) => r.reference)).size).toBe(50);
  });

  it('ignores product details and recipients supplied by the customer', async () => {
    await service.submit({ ...enquiry, to: 'evil@example.com', title: 'Free car', price: 0 });
    expect(email.sent[0]?.to).toBe(SALES_INBOX);
    expect(email.sent[0]?.text).not.toContain('Free car');
  });

  it('does not log personal details', async () => {
    await service.submit({ ...enquiry, phone: '020 7946 0000', message: 'Private note' });
    const logged = JSON.stringify(vi.mocked(console.info).mock.calls);

    expect(logged).toContain('ENQ-');
    expect(logged).not.toMatch(/Sam|sam@|7946|Private/);
  });
});
