# Stage log

Git is set up after implementation and review, at the author's request. This log records what each
stage contained, so the commits can match the real order of work. They will be made at the end and
will carry their real dates.

| Stage | Contents | Checks at the end of the stage |
|---|---|---|
| 0. Setup | Tooling, settings, CSP, server and web shells, `AGENTS.md`, plan, document drafts | 8 tests, type check, build |
| 1. Contracts and provider | `shared/contracts.ts`, `server/errors.ts`, `server/cache.ts`, product provider interface and Fake Store implementation | 55 tests, type check, build |
| 2. Catalogue API | `CatalogueService`, catalogue routes, error handler, featured products setting, image proxy | 116 tests, type check, build. Complete: author's six-point review passed with no code changes |
| 3. Enquiry API | `EmailProvider`, `SmtpEmailProvider`, `EnquiryService`, enquiry route with rate limit and body limit | 144 tests, type check, build, real delivery through Mailpit |
| 4. Browsing pages | Theme, API client, layout, search bar, category menu, home, category, search, product and not found pages | 167 tests, type check, build, checked in a browser at desktop and phone sizes |
| 5. Enquiry form | `EnquiryForm`, `FormField`, `EnquiryThanks`, sending enquiries from the API client | 182 tests, type check, build, full journey in a browser with Mailpit, including a mail outage |
| 6. Docker | `Dockerfile`, `docker-compose.yml`, `.dockerignore`, clean shutdown, README | 182 tests, type check, build, full journey in Docker from a clean copy, including a mail outage |

From Stage 1 onwards, a copy of the project at the end of each stage is kept in `.snapshots/`,
which is not committed. Stage 0 has no copy, so it will be committed together with Stage 1.
