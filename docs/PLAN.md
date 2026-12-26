# Implementation plan

The plan was approved before any code was written. This copy matches what was built: `docs/STAGES.md`
records what changed along the way, and `DECISIONS.md` gives the reasons.

## Architecture
```
React -> /api -> routes -> services -> ProductProvider -> Fake Store API
                                    -> EmailProvider   -> SMTP (Mailpit locally)
```

## Acceptance criteria
| Criterion | Frontend | Backend |
|---|---|---|
| Home shows 5 chosen products | `HomePage` | `CatalogueService` + `config/featured.ts` |
| Category shows top rated, then others | `CategoryPage` | `CatalogueService` |
| Search on button click | `SearchBar`, `SearchPage` | `CatalogueService` |
| Tile opens product details | `ProductTile`, `ProductPage` | `CatalogueService` |
| Enquiry emails sales, shows "Thank you" | `EnquiryForm` | `EnquiryService`, `EmailProvider` |

## API
| Endpoint | Success | Errors |
|---|---|---|
| `GET /api/products/featured` | `{ items }` | 503 |
| `GET /api/products` | `{ items }` | 503 |
| `GET /api/products?q=term` | `{ items }` | 400, 503 |
| `GET /api/products/:id` | `Product` | 400, 404, 503 |
| `GET /api/products/:id/image` | image | 400, 404, 503 |
| `GET /api/categories` | `{ items }` | 503 |
| `GET /api/categories/:slug` | `{ category, topRated, others }` | 400, 404, 503 |
| `POST /api/enquiries` | 201 `{ reference }` | 400, 404, 413, 429, 502, 503 |
| `GET /api/health` | `{ status }` | |

Errors: `{ "error": { "code", "message", "fields"? } }`

## Stages
- [x] 0. Setup
- [x] 1. Contracts and product provider
- [x] 2. Catalogue API
- [x] 3. Enquiry API
- [x] 4. Browsing pages
- [x] 5. Enquiry form
- [x] 6. Docker and full journey check
- [x] 7. Documents and fresh-copy check
- [ ] 8. Owner review
