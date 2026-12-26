import path from 'node:path';
import { createApp } from './app';
import { loadEnv } from './config/env';
import { featuredProductIds } from './config/featured';
import { FakeStoreProductProvider } from './providers/product/FakeStoreProductProvider';
import { CatalogueService } from './services/catalogueService';

const env = loadEnv(process.env);
const isProduction = env.NODE_ENV === 'production';

const productProvider = new FakeStoreProductProvider({
  baseUrl: env.PRODUCT_API_URL,
  timeoutMs: env.PRODUCT_API_TIMEOUT_MS,
  cache: { ttlMs: env.PRODUCT_CACHE_TTL_MS, maxEntries: env.PRODUCT_CACHE_MAX_ENTRIES },
  imageCache: { ttlMs: env.IMAGE_CACHE_TTL_MS, maxEntries: env.IMAGE_CACHE_MAX_ENTRIES },
});

const app = createApp({
  catalogue: new CatalogueService(productProvider, featuredProductIds),
  isProduction,
  webDir: isProduction ? path.resolve(import.meta.dirname, '../dist') : undefined,
});

app.listen(env.PORT, (error) => {
  if (error) throw error;
  console.log(`API listening on http://localhost:${env.PORT}`);
});
