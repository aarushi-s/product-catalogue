# Implementation plan

Approved before any code was written. Reasons for the choices are in `DECISIONS.md`.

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
- [ ] 3. Enquiry API
- [ ] 4. Browsing pages
- [ ] 5. Enquiry form
- [ ] 6. Docker and full journey check
- [ ] 7. Documents and fresh-copy check
- [ ] 8. Owner review
