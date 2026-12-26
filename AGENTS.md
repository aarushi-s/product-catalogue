# Instructions for coding agents

A product catalogue PoC: browse, search, view a product, send an enquiry.
The product source, email provider and look and feel will all change, so keep each replaceable.
The agreed plan is in `docs/PLAN.md`. Record new assumptions in `DECISIONS.md`.

## Commands
- `npm run dev`: API on :3000 and website on :5173 (needs `.env`, copied from `.env.example`)
- `docker compose up --build`: the production build on :8080, with Mailpit on :8025
- `npm test`, `npm run typecheck`, `npm run build`: all three must pass before a stage is done

## Boundaries
- `shared/`: Zod schemas and types for the API. The only code both sides import.
- `server/routes/`: validate input, call a service, choose the status. No business rules.
  Enquiries are the exception: `EnquiryService` validates them, so no caller can skip it.
- `server/services/`: business rules. No Express, HTTP or SMTP imports.
- `server/providers/`: the only code that knows Fake Store or SMTP. Convert to our types here.
- `server/server.ts`: the only place that chooses which providers to use.
- `web/`: calls `/api` only, through `web/api/client.ts`. Never import from `server/`.

## Rules
- The browser never contacts the product API, including for images.
- Every API error uses the shared error format. Never expose internal messages.
- An enquiry succeeds only if the email provider accepted the email.
- Use theme names from `web/theme.css` (`bg-brand`), not raw colours.
- Settings come from `server/config/env.ts`. Never commit `.env` or secrets.

## Working style
- Write tests with each feature. Tests use fake providers and never use the internet.
- Prefer plain, readable code. Comments explain why, not what.
- Ask before adding a dependency or a feature outside the acceptance criteria.
- Never skip an acceptance criterion silently.
- Do not commit, push or publish without the owner's approval.
