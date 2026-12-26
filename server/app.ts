import path from 'node:path';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { helmetOptions } from './config/security';
import { apiNotFound, errorHandler } from './errors';
import { catalogueRoutes } from './routes/catalogue';
import { enquiryRoutes, type RateLimitOptions } from './routes/enquiries';
import type { CatalogueService } from './services/catalogueService';
import type { EnquiryService } from './services/enquiryService';

export interface AppOptions {
  catalogue: CatalogueService;
  enquiries: EnquiryService;
  enquiryRateLimit: RateLimitOptions;
  isProduction: boolean;
  /** Folder holding the built website. Only set when Express should serve it. */
  webDir?: string;
  /** How many proxies, such as a load balancer, sit in front of us. */
  trustedProxies?: number;
}

/** Builds the app without opening a port, so tests can use it directly. */
export function createApp({
  catalogue,
  enquiries,
  enquiryRateLimit,
  isProduction,
  webDir,
  trustedProxies = 0,
}: AppOptions): Express {
  const app = express();
  // Rate limiting needs the customer's address, not the load balancer's.
  app.set('trust proxy', trustedProxies);
  app.use(helmet(helmetOptions(isProduction)));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use('/api', catalogueRoutes(catalogue));
  app.use('/api', enquiryRoutes(enquiries, enquiryRateLimit));
  app.use('/api', apiNotFound);

  if (webDir) {
    app.use(express.static(webDir));
    // Page addresses such as /products/1 are handled by React, so send index.html.
    app.get('/{*path}', (_req, res) => {
      res.sendFile(path.join(webDir, 'index.html'));
    });
  }

  app.use(errorHandler);
  return app;
}
