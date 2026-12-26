import path from 'node:path';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { helmetOptions } from './config/security';

export interface AppOptions {
  isProduction: boolean;
  /** Folder holding the built website. Only set when Express should serve it. */
  webDir?: string;
}

/** Builds the app without opening a port, so tests can use it directly. */
export function createApp({ isProduction, webDir }: AppOptions): Express {
  const app = express();
  app.use(helmet(helmetOptions(isProduction)));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  if (webDir) {
    app.use(express.static(webDir));
    // Page addresses such as /products/1 are handled by React, so send index.html.
    app.get(/^\/(?!api(\/|$))/, (_req, res) => {
      res.sendFile(path.join(webDir, 'index.html'));
    });
  }

  return app;
}
