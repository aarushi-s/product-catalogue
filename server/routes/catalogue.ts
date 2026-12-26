import { Router } from 'express';
import {
  categorySlugSchema,
  productIdSchema,
  searchTermSchema,
  type CategoryList,
  type CategoryPage,
  type Product,
  type ProductList,
} from '../../shared/contracts';
import { parseField } from '../errors';
import type { CatalogueService } from '../services/catalogueService';

// Express 5 passes errors from async handlers to the error handler for us.
export function catalogueRoutes(catalogue: CatalogueService): Router {
  const router = Router();

  // Everything, or only matches when ?q= is present. A blank q is an error, not "everything".
  router.get('/products', async (req, res) => {
    const { q } = req.query;
    const items =
      q === undefined
        ? await catalogue.listProducts()
        : await catalogue.search(parseField(searchTermSchema, 'q', q));
    res.json({ items } satisfies ProductList);
  });

  // Must come before /products/:id, or "featured" would be read as an ID.
  router.get('/products/featured', async (_req, res) => {
    res.json({ items: await catalogue.getFeatured() } satisfies ProductList);
  });

  router.get('/products/:id', async (req, res) => {
    const id = parseField(productIdSchema, 'id', req.params.id);
    res.json((await catalogue.getProduct(id)) satisfies Product);
  });

  router.get('/products/:id/image', async (req, res) => {
    const id = parseField(productIdSchema, 'id', req.params.id);
    const image = await catalogue.getProductImage(id);
    res
      .set('Content-Type', image.contentType)
      .set('Cache-Control', 'public, max-age=3600')
      .send(Buffer.from(image.data));
  });

  router.get('/categories', async (_req, res) => {
    res.json({ items: await catalogue.listCategories() } satisfies CategoryList);
  });

  router.get('/categories/:slug', async (req, res) => {
    const slug = parseField(categorySlugSchema, 'slug', req.params.slug);
    res.json((await catalogue.getCategory(slug)) satisfies CategoryPage);
  });

  return router;
}
