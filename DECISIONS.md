# Decisions and assumptions

## Assumptions
- "Top rated" on the home page means 5 products picked by the owner, listed in a config file.
- A category's top rated products are its best 2 by rating, then review count, then ID.
- Search ignores case. Every word must match somewhere in the title, description or category.
- Prices are in USD, because Fake Store gives no currency.
- Each enquiry covers one product. Name and email are required; phone and message are optional.

## Choices
- **One package, not a monorepo.** Both sides import `shared/` directly, with no workspace setup.
- **Images go through the backend.** Fake Store image links point at its own site, and the brief
  says the client must not call it directly.
- **The sales inbox setting has no default.** The server refuses to start without it, because a
  wrong inbox would lose enquiries silently.
- **Strict CSP in production only.** Vite's hot reload needs inline scripts and a WebSocket.

- **Malformed products are skipped and logged.** One bad record should not take down the
  catalogue. If nothing in the response is usable, the catalogue is reported as unavailable.
- **"Missing" and "broken" are different.** Fake Store answers an unknown product with 200 and an
  empty body. The provider treats that as not found, but treats malformed data as an outage.
- **The cache is one small class.** It has an expiry time and a size limit, drops the oldest entry
  when full, and shares one load between simultaneous requests. Errors and missing products are
  not cached. Each server process has its own cache.
- **Product details come from the source's own product endpoint**, not from the cached list,
  because a future source may return fewer details in its list. The two can differ until the
  cache expires.

- **Listing and search share one endpoint.** `GET /api/products` returns everything and `?q=`
  narrows it. A blank `q` is an error, so an empty search never looks like a full result.
- **The image proxy accepts only a product ID.** The image address comes from the product data and
  must match the configured scheme, host and port. Redirects, SVG files, non-images and anything
  over 5 MB are refused. Images are cached on the server (50 images, 1 hour) and in the browser.
- **Rules live in the service, not the provider.** Ranking and search work for any product source.
  With thousands of products, search would move into the provider.

## Known limits
- Search matches parts of words, so "men" also finds "women" and "elements".
- Featured product IDs belong to Fake Store and must be updated if the source changes.

## Simplified or left out
- **Database:** nothing in the criteria needs one. The trade-off is that the email is the only
  record of an enquiry, so a failed email must show the customer an error.
- **Fallback when Fake Store is down:** deferred. Visitors see an error once the cache expires.
- **Admin screen, pagination, login, cart, AWS deployment:** not in the acceptance criteria.

## With another day
To be completed in Stage 7.
