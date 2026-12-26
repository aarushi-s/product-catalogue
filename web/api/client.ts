import {
  apiErrorSchema,
  type CategoryList,
  type CategoryPage,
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
  ) {
    super(message);
  }
}

// The only place in the website that makes network requests.
async function get<T>(path: string, signal: AbortSignal): Promise<T> {
  try {
    const response = await fetch(`/api${path}`, { signal });
    const body: unknown = await response.json();
    if (response.ok) return body as T;

    const { error } = apiErrorSchema.parse(body);
    throw new ApiRequestError(error.code, error.message);
  } catch (error) {
    if (error instanceof ApiRequestError) throw error;
    throw new ApiRequestError(undefined, 'We could not load this. Please try again.');
  }
}

const segment = encodeURIComponent;

export const api = {
  getFeatured: (signal: AbortSignal) => get<ProductList>('/products/featured', signal),
  getCategories: (signal: AbortSignal) => get<CategoryList>('/categories', signal),
  getCategory: (slug: string, signal: AbortSignal) =>
    get<CategoryPage>(`/categories/${segment(slug)}`, signal),
  getProduct: (id: string, signal: AbortSignal) => get<Product>(`/products/${segment(id)}`, signal),
  search: (term: string, signal: AbortSignal) =>
    get<ProductList>(`/products?q=${segment(term)}`, signal),
};
