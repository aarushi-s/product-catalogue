import { randomBytes } from 'node:crypto';
import {
  enquirySchema,
  type Enquiry,
  type EnquiryReceipt,
  type Product,
} from '../../shared/contracts';
import { AppError, parseInput } from '../errors';
import type { EmailMessage, EmailProvider } from '../providers/email/EmailProvider';
import type { ProductProvider } from '../providers/product/ProductProvider';

export class EnquiryService {
  constructor(
    private readonly products: ProductProvider,
    private readonly email: EmailProvider,
    private readonly salesInbox: string,
  ) {}

  /** Resolves only after the email was accepted. Every failure rejects with an AppError. */
  async submit(input: unknown): Promise<EnquiryReceipt> {
    const enquiry = parseInput(enquirySchema, input);

    // Product details come from the catalogue, never from the request.
    const product = await this.products.getProduct(enquiry.productId);
    if (!product) throw new AppError('NOT_FOUND', 'We could not find that product.');

    const reference = `ENQ-${randomBytes(6).toString('hex').toUpperCase()}`;
    try {
      await this.email.send(composeEmail(this.salesInbox, reference, enquiry, product));
    } catch (cause) {
      throw new AppError(
        'EMAIL_FAILED',
        'We could not send your enquiry. Please try again shortly.',
        { cause },
      );
    }

    // The reference links this line to the email without logging personal details.
    console.info(`Enquiry ${reference} sent for product ${product.id}`);
    return { reference };
  }
}

function composeEmail(
  to: string,
  reference: string,
  enquiry: Enquiry,
  product: Product,
): EmailMessage {
  const title = product.title.replace(/\s+/g, ' ');
  return {
    to,
    replyTo: { name: enquiry.name, address: enquiry.email },
    subject: `Product enquiry: ${title} (${reference})`,
    // The message goes last, so customer text cannot be mistaken for the details above it.
    text: [
      `Reference: ${reference}`,
      '',
      `Product: ${title}`,
      `Product ID: ${product.id}`,
      `Price: ${product.price.amount.toFixed(2)} ${product.price.currency}`,
      '',
      `Name: ${enquiry.name}`,
      `Email: ${enquiry.email}`,
      `Phone: ${enquiry.phone ?? 'Not given'}`,
      '',
      'Message:',
      enquiry.message || 'None',
    ].join('\n'),
  };
}
