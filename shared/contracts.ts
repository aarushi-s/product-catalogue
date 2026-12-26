import { z } from 'zod';

// Zod speeds itself up by generating code, which our Content Security Policy blocks in the
// browser. This turns that off, and must run before any schema is created.
z.config({ jitless: true });

// The API contract, in our own terms. Nothing here should reflect a particular
// product source: providers convert their data into these shapes.

// --- Catalogue ---

/** IDs are strings because a future product source may not use numbers. */
export const productIdSchema = z.string('Invalid product ID').regex(/^[A-Za-z0-9_-]{1,64}$/, 'Invalid product ID');

export const categorySlugSchema = z
  .string()
  .max(64)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Invalid category');

export const searchTermSchema = z
  .string()
  .trim()
  .min(1, 'Enter a search term')
  .max(100, 'Use 100 characters or fewer');

export const categorySchema = z.object({
  slug: categorySlugSchema,
  name: z.string().min(1),
});
export type Category = z.infer<typeof categorySchema>;

export const productSchema = z.object({
  id: productIdSchema,
  title: z.string().min(1),
  description: z.string(),
  /** A path on our own API, never the product source's address. */
  imageUrl: z.string().startsWith('/api/'),
  price: z.object({
    amount: z.number().nonnegative(),
    currency: z.string().length(3),
  }),
  category: categorySchema,
  rating: z.object({
    average: z.number().min(0).max(5),
    count: z.number().int().nonnegative(),
  }),
});
export type Product = z.infer<typeof productSchema>;

export const productImagePath = (id: string) => `/api/products/${id}/image`;

export interface ProductList {
  items: readonly Product[];
}

export interface CategoryList {
  items: readonly Category[];
}

export interface CategoryPage {
  category: Category;
  topRated: readonly Product[];
  /** The rest of the category. Never repeats a top rated product. */
  others: readonly Product[];
}

// --- Enquiries ---

// Name and email end up in email headers, where a line break could inject extra headers.
// The pattern refuses every control character and Unicode line separator, not only CR and LF.
const singleLine = (max: number, missing: string) =>
  z
    .string(missing)
    .trim()
    .min(1, missing)
    .max(max, `Use ${max} characters or fewer`)
    .regex(/^[^\p{Cc}\p{Zl}\p{Zp}]*$/u, 'Must be a single line');

export const enquirySchema = z.object({
  productId: productIdSchema,
  name: singleLine(100, 'Enter your name'),
  email: singleLine(254, 'Enter your email').pipe(z.email('Enter a valid email')),
  phone: z
    .string()
    .trim()
    .regex(/^[+\d() .-]{6,30}$/, 'Enter a valid phone number')
    .optional(),
  message: z.string().trim().max(2000, 'Use 2000 characters or fewer').optional(),
});
export type Enquiry = z.infer<typeof enquirySchema>;

export interface EnquiryReceipt {
  /** Quoted to the customer and in the email, so both sides can refer to it. */
  reference: string;
}

// --- Errors ---

export const errorCodeSchema = z.enum([
  'VALIDATION_FAILED',
  'BAD_REQUEST',
  'NOT_FOUND',
  'PAYLOAD_TOO_LARGE',
  'RATE_LIMITED',
  'INTERNAL_ERROR',
  'EMAIL_FAILED',
  'CATALOGUE_UNAVAILABLE',
]);
export type ErrorCode = z.infer<typeof errorCodeSchema>;

export const apiErrorSchema = z.object({
  error: z.object({
    code: errorCodeSchema,
    message: z.string(),
    /** Messages by form field, for VALIDATION_FAILED. */
    fields: z.record(z.string(), z.string()).optional(),
  }),
});
export type ApiError = z.infer<typeof apiErrorSchema>;

/** The first problem with each field, so the form and the API word errors the same way. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const { path, message } of error.issues) {
    if (path.length > 0) fields[String(path[0])] ??= message;
  }
  return fields;
}
