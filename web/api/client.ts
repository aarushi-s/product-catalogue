import {
  apiErrorSchema,
  type CategoryList,
  type CategoryPage,
  type Enquiry,
  type EnquiryReceipt,
  type ErrorCode,
  type Product,
  type ProductList,
} from '../../shared/contracts';

/** A failed request, with a message that can be shown to the customer. */
export class ApiRequestError extends Error {
  constructor(
    /** Missing when the server could not be reached or its reply made no sense. */
    readonly code: ErrorCode | undefined,
    message: string,
    /** Messages by form field, when the server refused what was entered. */
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

// The only place in the website that makes network requests.
async function request<T>(
  path: string,
  init: RequestInit,
  { successStatus, fallbackMessage }: { successStatus: number; fallbackMessage: string },
): Promise<T> {
  try {
    const response = await fetch(`/api${path}`, init);
    const body: unknown = await response.json();
    if (response.status === successStatus) return body as T;

    const { error } = apiErrorSchema.parse(body);
    throw new ApiRequestError(error.code, error.message, error.fields);
  } catch (error) {
    if (error instanceof ApiRequestError) throw error;
    throw new ApiRequestError(undefined, fallbackMessage);
  }
}

const get = <T>(path: string, signal: AbortSignal) =>
  request<T>(
    path,
    { signal },
    { successStatus: 200, fallbackMessage: 'We could not load this. Please try again.' },
  );

const segment = encodeURIComponent;

export const api = {
  getFeatured: (signal: AbortSignal) => get<ProductList>('/products/featured', signal),
  getCategories: (signal: AbortSignal) => get<CategoryList>('/categories', signal),
  getCategory: (slug: string, signal: AbortSignal) =>
    get<CategoryPage>(`/categories/${segment(slug)}`, signal),
  getProduct: (id: string, signal: AbortSignal) => get<Product>(`/products/${segment(id)}`, signal),
  search: (term: string, signal: AbortSignal) =>
    get<ProductList>(`/products?q=${segment(term)}`, signal),
  sendEnquiry: (enquiry: Enquiry) =>
    request<EnquiryReceipt>(
      '/enquiries',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(enquiry),
      },
      {
        // Only "created" means the email was accepted.
        successStatus: 201,
        fallbackMessage:
          'We could not confirm that your enquiry was sent. Check your connection and try again.',
      },
    ),
};
