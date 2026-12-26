# Product Catalogue

A proof-of-concept catalogue. Customers can browse, search, view a product and send an enquiry,
which arrives in the sales inbox as an email.

**Stack:** React, TypeScript, Vite and Tailwind CSS, with a Node.js and Express backend. Product
data comes from the [Fake Store API](https://fakestoreapi.com), always through the backend.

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

Everything has a working default. To change something, copy the example file, edit it, and run
`docker compose up --build` again.

```bash
cp .env.example .env
```

| Setting | Meaning | Default |
|---|---|---|
| `SALES_INBOX_EMAIL` | Who receives enquiries | `sales@example.com` |
| `MAIL_FROM` | The sender address on those emails | `catalogue@example.com` |
| `APP_PORT`, `MAILPIT_PORT`, `MAILPIT_SMTP_PORT` | Ports used on your computer | `8080`, `8025`, `1025` |

[`.env.example`](.env.example) lists the rest: product source, timeouts, caches, rate limit and mail
server. Docker Compose always uses its own Mailpit, whatever the `SMTP_` settings say. The 5
featured products are chosen in [`server/config/featured.ts`](server/config/featured.ts).

Never commit `.env`. Git and the Docker image both ignore it.

## Work on the code

You need Node 22 or later. This gives you hot reload at http://localhost:5173.

```bash
npm install
cp .env.example .env
docker compose up -d mailpit
npm run dev
```

Before finishing a change:

```bash
npm test
npm run typecheck
npm run build
```

The tests use fakes, so they need neither the internet nor Docker.

## Troubleshooting

| Problem | What to do |
|---|---|
| `Cannot connect to the Docker daemon` | Start Docker Desktop and wait until it is running. |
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

## More

- [`DECISIONS.md`](DECISIONS.md): assumptions, choices, and what was left out
- [`AI_USAGE.md`](AI_USAGE.md): how AI was used
- [`docs/PLAN.md`](docs/PLAN.md): the plan and API

## Submission

- Assignment received: **[DATE TO BE CONFIRMED]**
- Time spent: **[TO BE COMPLETED BY THE AUTHOR]**
