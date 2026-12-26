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

- **"Thank you" means the mail server accepted the email.** The customer waits for that answer
  (up to 10 seconds per step if the server stalls) instead of the email being queued. This is
  honest without a database, but slower, and acceptance does not prove it reached the inbox.
- **`EnquiryService` validates enquiries itself**, so no other caller can skip the checks.
- **Sales can reply straight to the customer.** The customer is the Reply-To address, not the
  sender, because sending as the customer's address would fail spam checks.
- **A mail login is only sent over an encrypted connection.** Without one, sending fails.
- **Enquiries are limited to 10 attempts per IP address every 15 minutes**, counting failures.
  Behind a load balancer, `TRUSTED_PROXIES` must be set, or all customers share one limit.
- **Logs hold the enquiry reference, not the customer's details.**

- **The search term lives in the address** (`/search?q=...`), so searches can be shared and the
  Back button works. Nothing is sent while typing.
- **One small hook loads data (`useApi`)**, not a library such as TanStack Query. It covers loading,
  errors, retry and late replies. A library would earn its place once pages need shared caching.
- **The website trusts the shape of successful API replies.** Both sides share the same types, and
  the backend has already validated the data. Error replies are checked.
- **The form uses the same rules and wording as the API**, from `shared/`. Checking in the browser
  is for convenience. The backend checks everything again.
- **The form opens on the product page**, so the customer can still see the product.
- **"Thank you" needs a 201 reply.** If the connection drops, the form says it could not confirm
  the enquiry was sent, because it may have been.
- **One container serves the website and the API**, so there is one address, no cross-origin setup
  and one thing to deploy. On AWS it could run as it is on ECS, with SES as the mail server.
- **Docker starts without any settings.** Compose supplies a default sales inbox, which is safe
  because Mailpit catches everything. The server itself still refuses to start without one.
- **The container has few privileges.** It does not run as root, cannot change its own files, and
  its image leaves out everything not listed in `.dockerignore`, so new secrets stay out.
- **React is a development dependency**, because it is built into the website and the server never
  loads it. `tsx` is a runtime one, because it runs the TypeScript server without a build step.
- **The health check covers only the app itself.** Including Fake Store or the mail server would
  restart a healthy app whenever one of them had a problem.
- **The look is a placeholder.** Colours, type and shape are in `web/theme.css`, and the name and
  strapline are in `web/brand.ts`, ready for the creative work.
- **Zod's code generation is turned off**, because the strict CSP blocks it in the browser.

## Known limits
- An image that takes over 5 seconds shows as "No image" until the page is reloaded. This was seen
  once during development. A single automatic retry would help.
- Details typed into the form are lost if the customer reloads or leaves the page.
- Going back to a page loads its data again, because the website keeps no cache. The backend's
  cache makes this quick.
- If the connection drops just after the mail server accepts an email, the customer sees an error
  and may send it again. Sales would then get two emails with different references.
- The customer gets no confirmation email. The criteria ask only for an on-screen message.
- The rate limit is kept in memory, so it resets on restart and each server counts separately.
  People sharing one internet connection also share a limit.
- Search matches parts of words, so "men" also finds "women" and "elements".
- Featured product IDs belong to Fake Store and must be updated if the source changes.

## Simplified or left out
- **Database:** nothing in the criteria needs one. The trade-off is that the email is the only
  record of an enquiry, so a failed email must show the customer an error.
- **Fallback when Fake Store is down:** deferred. Visitors see an error once the cache expires.
- **Admin screen, pagination, login, cart, AWS deployment:** not in the acceptance criteria.

## With another day
To be completed in Stage 7.
