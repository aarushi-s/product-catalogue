import type { Category, CategoryPage, Product } from '../../shared/contracts';
import { AppError } from '../errors';
import type { ProductImage, ProductProvider } from '../providers/product/ProductProvider';

const TOP_RATED_PER_CATEGORY = 2;

/**
 * The catalogue's business rules. Filtering happens here, in memory, because the
 * catalogue is small. With thousands of products, move search into the provider.
 */
export class CatalogueService {
  constructor(
    private readonly products: ProductProvider,
    private readonly featuredIds: readonly string[],
  ) {}

  listProducts(): Promise<readonly Product[]> {
    return this.products.listProducts();
  }

  /** The hand-picked products, in the order they were picked. */
  async getFeatured(): Promise<readonly Product[]> {
    const all = await this.products.listProducts();
    return this.featuredIds.flatMap((id) => {
      const product = all.find((p) => p.id === id);
      if (!product) console.warn(`Featured product ${id} was not found`);
      return product ?? [];
    });
  }

  /** Products where every word appears in the title, description or category. */
  async search(term: string): Promise<readonly Product[]> {
    const words = term.toLowerCase().split(/\s+/).filter(Boolean);
    const all = await this.products.listProducts();
    return all.filter((p) => {
      const text = `${p.title} ${p.description} ${p.category.name}`.toLowerCase();
      return words.every((word) => text.includes(word));
    });
  }

  async getProduct(id: string): Promise<Product> {
    const product = await this.products.getProduct(id);
    if (!product) throw new AppError('NOT_FOUND', 'We could not find that product.');
    return product;
  }

  async getProductImage(id: string): Promise<ProductImage> {
    const image = await this.products.getProductImage(id);
    if (!image) throw new AppError('NOT_FOUND', 'We could not find that image.');
    return image;
  }

  listCategories(): Promise<readonly Category[]> {
    return this.products.listCategories();
  }

  async getCategory(slug: string): Promise<CategoryPage> {
    const [categories, all] = await Promise.all([
      this.products.listCategories(),
      this.products.listProducts(),
    ]);
    const category = categories.find((c) => c.slug === slug);
    if (!category) throw new AppError('NOT_FOUND', 'We could not find that category.');

    const ranked = all.filter((p) => p.category.slug === slug).sort(byRating);
    return {
      category,
      topRated: ranked.slice(0, TOP_RATED_PER_CATEGORY),
      others: ranked.slice(TOP_RATED_PER_CATEGORY),
    };
  }
}

/** Best rating first, then most reviews, then ID, so the order never varies. */
function byRating(a: Product, b: Product): number {
  return (
    b.rating.average - a.rating.average ||
    b.rating.count - a.rating.count ||
    a.id.localeCompare(b.id, 'en', { numeric: true })
  );
}
