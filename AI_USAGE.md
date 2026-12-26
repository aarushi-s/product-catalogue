# AI usage

> Draft log, kept during the build. The author must check and complete it before submission.

## Tools
- Claude Code with Claude Opus 5.6

## Agent instructions and plan
- `AGENTS.md` (`CLAUDE.md` points to it)
- `docs/PLAN.md`

## Moments that shaped the solution
1. Asked for questions and a plan before any implementation.
2. Gave a written spec: stack, provider interfaces, and logic kept out of the routes.
3. Refined the plan: restricted the image proxy, deferred fallbacks, and kept shared contracts
   only if they needed no monorepo setup. This led to a single package.
4. Asked for separate development and production CSP, and an image cache with both a time limit
   and a size limit.

5. Gave a detailed Stage 1 spec, including the failure cases the provider and cache must handle.

## Work log
### Stage 1: contracts and product provider
- The AI wrote `shared/contracts.ts`, `server/errors.ts`, `server/cache.ts`, the `ProductProvider`
  interface, `FakeStoreProductProvider`, and their tests.
- The AI chose to skip malformed products, to separate "missing" from "unavailable", and to accept
  only whole-number IDs in the Fake Store provider. An ID of `categories` would otherwise have
  called a different endpoint.
- Checks beyond the test suite: broke the code in six ways on scratch copies to confirm that tests
  failed each time, and ran the provider against the live API and a stalled local server.

### Stage 2: catalogue API
- The AI wrote `CatalogueService`, the catalogue routes, the shared error handler, the image proxy,
  and their tests.
- The AI picked the 5 featured product IDs as an example. The author should confirm or change them
  in `server/config/featured.ts`.
- Checks beyond the test suite: broke the image, sorting and search rules in six ways on scratch
  copies to confirm that tests failed each time, ran every endpoint against the live API, and ran
  the server with the product source unavailable.

### Stage 3: enquiry API
- The AI wrote the `EmailProvider` interface, `SmtpEmailProvider`, `EnquiryService`, the enquiry
  route and their tests, from the author's detailed spec.
- The AI added three things the spec did not ask for: a `TRUSTED_PROXIES` setting, so rate
  limiting works behind a load balancer; a refusal to send a mail login without encryption; and a
  startup check for half-completed mail logins.
- Checks beyond the test suite: sent a real enquiry through Mailpit with awkward characters in the
  name and message; tried mail servers that refused, stalled, were offline or had no encryption;
  and broke the code in six ways on scratch copies to confirm that tests failed each time.

### Stage 4: browsing pages
- The AI wrote the theme, API client, components, pages and UI tests from the author's spec, and
  chose the placeholder name, wording and colours.
- The AI checked the production build in a browser at desktop and phone sizes, with live data.

### Stage 5: enquiry form
- The AI wrote the enquiry form, the thank you message and their tests from the author's spec.
- The AI moved one small function, which lists the problems with each field, from the server into
  `shared/`, so the form and the API use the same wording. The enquiry API did not change.
- The AI ran the whole journey in a browser with Mailpit: a form with mistakes, a real mail outage,
  a retry that kept the customer's details, and a triple click that sent one email.

### Stage 6: Docker
- The AI wrote the Docker files, the clean shutdown and the README from the author's spec.
- The AI started everything from a clean copy with no `.env`, planted fake secret files to confirm
  they stayed out of the image, and ran the full journey in a browser with a mail outage.
- While running the site, the author found that slow product images were being given up on. The AI
  measured it, and it is recorded as a known limit in `DECISIONS.md`.

## Where the AI was wrong
- An early plan would have sent Fake Store image links to the browser, breaking the rule that the
  client never calls it. The AI corrected this when planning again from the author's written
  requirement.
- The first version of the cache needed type casts and kept an expired entry if reloading it
  failed. The AI found both when reviewing its own code, before the tests were written.
- The first version of the image data parsing was more complicated than needed. The AI simplified
  it when reviewing its own code.
- Stage 4 passed every test with two faults that only showed in a real browser: tall pictures made
  product tiles uneven, and Zod triggered a CSP error on every page. The AI found both by looking
  at the running site, and fixed them.
- The server's startup message gave port 3000, which is wrong for anyone using Docker, where the
  site is on 8080. The AI noticed when starting the containers, and reworded it.
