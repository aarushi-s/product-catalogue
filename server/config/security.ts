import type { HelmetOptions } from 'helmet';

/**
 * Production: Express serves the website, so a strict CSP applies. The browser may
 * only talk to our own origin, which also blocks any direct call to the product API.
 *
 * Development: Vite serves the website and needs inline scripts and a WebSocket for
 * hot reload, so no CSP is sent.
 */
export function helmetOptions(isProduction: boolean): HelmetOptions {
  if (!isProduction) return { contentSecurityPolicy: false };

  return {
    contentSecurityPolicy: {
      // Defaults are off because they include upgrade-insecure-requests, which can
      // break the site when it is run locally over plain http.
      useDefaults: false,
      directives: {
        defaultSrc: ["'self'"],
        imgSrc: ["'self'", 'data:'],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
      },
    },
  };
}
