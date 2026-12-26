# Product Catalogue

A proof-of-concept catalogue. Customers can browse, search, view a product and send an enquiry,
which arrives in the sales inbox as an email.

It covers all five acceptance criteria: featured products, categories, search, product details and
enquiries. It is meant to be built on, so the product source, email provider and look and feel can
each be replaced without touching the rest.

## Stack

| Layer | Choice | Why |
|---|---|---|
| Client | React and TypeScript, with Vite and Tailwind CSS | A website is the quickest for the entrepreneur and reviewers to try, with nothing to install |
| Backend | Node.js and TypeScript, with Express | One language throughout, so the website and API share the same types and validation rules |
| Email | Nodemailer over SMTP, with Mailpit locally | Works with almost any email service, and needs no account to try |
| Tests | Vitest, Supertest, React Testing Library | Fast, and need neither the internet nor Docker |

## Architecture

```
Browser ── /api ──> routes ──> services ──> ProductProvider ──> Fake Store API
(React)             (HTTP)     (rules)  └─> EmailProvider ────> SMTP server
```

| Folder | Contains |
|---|---|
| `web/` | The website. All requests go through `web/api/client.ts`, and only to our backend |
| `server/routes/` | HTTP: input, limits and status codes |
| `server/services/` | Business rules: ranking, search and enquiries |
| `server/providers/` | The only code that knows about Fake Store or SMTP |
| `shared/` | The API contract: types and validation rules used by both sides |

| To change | Replace |
|---|---|
| Product source | Write another `ProductProvider`, choose it in `server/server.ts`, and update the featured IDs |
| Email provider | Change the `SMTP_` settings, or write another `EmailProvider` |
| Look and feel | `web/theme.css` for colours, type and shape, and `web/brand.ts` for the name |

The API is listed in [`docs/PLAN.md`](docs/PLAN.md), and the reasoning is in
[`DECISIONS.md`](DECISIONS.md).

## Run it

You need [Docker Desktop](https://www.docker.com/products/docker-desktop/) (or Docker with Compose
2.24 or later) and an internet connection. No accounts or settings are needed.

```bash
docker compose up --build
```

| What | Where |
|---|---|
| Product catalogue | http://localhost:8080 |
| Sales inbox (Mailpit) | http://localhost:8025 |
| Health check | http://localhost:8080/api/health |

To see an enquiry arrive, open a product, choose **Enquire**, send the form, then look in the sales
inbox. Mailpit catches every email, so nothing is really delivered.

**To stop:** press `Ctrl+C`, then remove the containers:

```bash
docker compose down
```

## Settings

Docker needs no settings. To change something, copy the example file, edit it, and run
`docker compose up --build` again.

```bash
cp .env.example .env
```

| Setting | Meaning | Default |
|---|---|---|
| `SALES_INBOX_EMAIL` | Who receives enquiries | `sales@example.com` in Docker, otherwise required |
| `MAIL_FROM` | The sender address on those emails | `catalogue@example.com` |
| `APP_PORT`, `MAILPIT_PORT`, `MAILPIT_SMTP_PORT` | Docker only: ports on your computer | `8080`, `8025`, `1025` |
| `PORT` | Without Docker: the backend's port | `3000` |
| `PRODUCT_API_URL` | Fake Store address | `https://fakestoreapi.com` |
| `PRODUCT_API_TIMEOUT_MS` | How long to wait for Fake Store | `5000` |
| `PRODUCT_CACHE_TTL_MS`, `PRODUCT_CACHE_MAX_ENTRIES` | Product cache: lifetime and size | `60000`, `100` |
| `IMAGE_CACHE_TTL_MS`, `IMAGE_CACHE_MAX_ENTRIES` | Image cache: lifetime and size | `3600000`, `50` |
| `SMTP_HOST`, `SMTP_PORT` | Without Docker: the mail server | `localhost`, `1025` |
| `SMTP_USER`, `SMTP_PASSWORD` | Without Docker: mail login. Set both or neither | none |
| `SMTP_TIMEOUT_MS` | How long to wait for each step with the mail server | `10000` |
| `ENQUIRY_RATE_MAX`, `ENQUIRY_RATE_WINDOW_MS` | Enquiry attempts allowed per IP address, and the period | `10`, `900000` |
| `TRUSTED_PROXIES` | Number of proxies in front of the app, such as a load balancer | `0` |

Docker Compose always uses its own Mailpit, whatever the `SMTP_HOST`, `SMTP_PORT` and login settings
say. The 5 featured products are chosen in
[`server/config/featured.ts`](server/config/featured.ts).

Never commit `.env`. Git and the Docker image both ignore it.

## Work on the code

You need Node 22 or later. This gives you hot reload at http://localhost:5173.

```bash
npm install
cp .env.example .env
docker compose up -d mailpit
npm run dev
```

## Test

```bash
npm test
npm run typecheck
npm run build
```

The tests cover the business rules, both providers, every API endpoint and its errors, and the
website's main journeys. They use fakes, so they need neither the internet nor Docker.

`npm run test:watch` runs the tests again as you edit.

## Troubleshooting

| Problem | What to do |
|---|---|
| `failed to connect to the docker API`, or `Cannot connect to the Docker daemon` | Start Docker Desktop and wait until it is running. |
| `port is already allocated` or `address already in use` | Something else uses that port. Change `APP_PORT`, `MAILPIT_PORT` or `MAILPIT_SMTP_PORT` in `.env`. |
| "Something went wrong" instead of products | Fake Store is slow or unreachable. Check your connection, then choose **Try again**. |
| "No image" on a product | That image took over 5 seconds. Reload the page. |
| "We could not send your enquiry" | Mailpit is not running. Check with `docker compose ps`, and start it with `docker compose up -d mailpit`. |
| "Too many enquiries" | The limit is 10 attempts in 15 minutes. Restart the app, or raise `ENQUIRY_RATE_MAX`. |
| `Invalid configuration` at startup | The message names the setting to fix. With npm, check that `.env` exists. |

To see what the app is doing:

```bash
docker compose logs app
```

## Known limitations

- Enquiries are not stored. The email is the only record, so a failed email shows an error.
- If Fake Store is down, products cannot be shown once the one-minute cache expires.
- An image that takes over 5 seconds shows "No image" until the page is reloaded.
- Search matches parts of words, so "men" also finds "women".
- Limits and caches are kept in memory, so they reset when the app restarts.

[`DECISIONS.md`](DECISIONS.md) explains these and lists the rest.

## More

- [`DECISIONS.md`](DECISIONS.md): assumptions, choices, and what was left out
- [`AI_USAGE.md`](AI_USAGE.md): how AI was used
- [`docs/PLAN.md`](docs/PLAN.md): the plan and API

## Time spent

2 to 3 hours of the author's time in total. Most of it went on planning and reviewing, while the AI did
most of the building and testing.
