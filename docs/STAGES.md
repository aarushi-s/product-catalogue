# Stage log

What was built, in order, and how it was checked. The author reviewed and approved each stage before
the next began. The test counts are the totals at the end of each stage.

Git is set up after implementation, at the author's request. A copy of the project at the end of each
stage, from Stage 1 onwards, is kept in `.snapshots/`, which is not committed. The commits will follow
these stages and carry the real dates they were made. Stage 0 has no copy, so it will be committed
together with Stage 1.

| Stage | Tests | Type check | Build |
|---|---|---|---|
| 0. Setup | 8 | Passed | Passed |
| 1. Contracts and product provider | 55 | Passed | Passed |
| 2. Catalogue API | 116 | Passed | Passed |
| 3. Enquiry API | 144 | Passed | Passed |
| 4. Browsing pages | 167 | Passed | Passed |
| 5. Enquiry form | 182 | Passed | Passed |
| 6. Docker | 182 | Passed | Passed |
| 7. Documents | 182 | Passed | Passed |

## 0. Setup
- **Built:** tooling, settings, security headers, empty server and website, `AGENTS.md`, plan.
- **Also checked:** the development proxy, hot reload, and that the browser blocks a direct call to
  Fake Store in production.

## 1. Contracts and product provider
- **Built:** `shared/contracts.ts`, `server/errors.ts`, `server/cache.ts`, the `ProductProvider`
  interface and `FakeStoreProductProvider`.
- **Also checked:** the live Fake Store API and a stalled local server.

## 2. Catalogue API
- **Built:** `CatalogueService`, the catalogue routes, the shared error handler, the featured products
  setting and the image proxy.
- **Changed from the plan:** `GET /api/products` without a search term returns everything, because the
  author asked for a listing endpoint.
- **Also checked:** every endpoint against the live API, and the image proxy against hostile local
  servers. The author's six-point review needed no code changes.

## 3. Enquiry API
- **Built:** the `EmailProvider` interface, `SmtpEmailProvider`, `EnquiryService`, and the enquiry
  route with its limits.
- **Changed from the plan:** the service validates enquiries instead of the route, as the author
  specified.
- **Also checked:** a real email through Mailpit, and mail servers that refused, stalled, were offline
  or had no encryption.

## 4. Browsing pages
- **Built:** theme, API client, layout, search bar, category menu, and the home, category, search,
  product and not found pages.
- **Also checked:** the production build in a browser at desktop and phone sizes. This found two
  faults the tests had missed, both fixed.

## 5. Enquiry form
- **Built:** `EnquiryForm`, `FormField`, `EnquiryThanks`, and sending enquiries from the API client.
- **Also checked:** the full journey in a browser with Mailpit, including a mail outage and a retry.

## 6. Docker
- **Built:** `Dockerfile`, `docker-compose.yml`, `.dockerignore`, clean shutdown and the README.
- **Also checked:** the full journey in Docker from a clean copy, a mail outage, changed settings, and
  the image's contents and privileges.

## 7. Documents
- **Written:** README, `DECISIONS.md`, `AI_USAGE.md` and this log, checked against the code.
- **Also checked:** the README's Docker and development instructions, from a fresh copy.
- **Code changes:** none.
