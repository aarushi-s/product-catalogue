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

## Where the AI was wrong
- An early plan would have sent Fake Store image links to the browser, breaking the rule that the
  client never calls it. The AI corrected this when planning again from the author's written
  requirement.
- The first version of the cache needed type casts and kept an expired entry if reloading it
  failed. The AI found both when reviewing its own code, before the tests were written.
- The first version of the image data parsing was more complicated than needed. The AI simplified
  it when reviewing its own code.
