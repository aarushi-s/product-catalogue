import path from 'node:path';
import { createApp } from './app';
import { loadEnv } from './config/env';
import { featuredProductIds } from './config/featured';
import { SmtpEmailProvider } from './providers/email/SmtpEmailProvider';
import { FakeStoreProductProvider } from './providers/product/FakeStoreProductProvider';
import { CatalogueService } from './services/catalogueService';
import { EnquiryService } from './services/enquiryService';

const env = loadEnv(process.env);
const isProduction = env.NODE_ENV === 'production';

const productProvider = new FakeStoreProductProvider({
  baseUrl: env.PRODUCT_API_URL,
  timeoutMs: env.PRODUCT_API_TIMEOUT_MS,
  cache: { ttlMs: env.PRODUCT_CACHE_TTL_MS, maxEntries: env.PRODUCT_CACHE_MAX_ENTRIES },
  imageCache: { ttlMs: env.IMAGE_CACHE_TTL_MS, maxEntries: env.IMAGE_CACHE_MAX_ENTRIES },
});

const emailProvider = new SmtpEmailProvider({
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,
  auth:
    env.SMTP_USER && env.SMTP_PASSWORD
      ? { user: env.SMTP_USER, pass: env.SMTP_PASSWORD }
      : undefined,
  from: env.MAIL_FROM,
  timeoutMs: env.SMTP_TIMEOUT_MS,
});

const app = createApp({
  catalogue: new CatalogueService(productProvider, featuredProductIds),
  enquiries: new EnquiryService(productProvider, emailProvider, env.SALES_INBOX_EMAIL),
  enquiryRateLimit: { windowMs: env.ENQUIRY_RATE_WINDOW_MS, max: env.ENQUIRY_RATE_MAX },
  trustedProxies: env.TRUSTED_PROXIES,
  isProduction,
  webDir: isProduction ? path.resolve(import.meta.dirname, '../dist') : undefined,
});

const server = app.listen(env.PORT, (error) => {
  if (error) throw error;
  console.log(`Server ready on port ${env.PORT}`);
});

// Docker and AWS send SIGTERM to stop a container. Finish current requests, then exit.
process.on('SIGTERM', () => server.close());
