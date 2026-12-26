# Decisions and assumptions

All five acceptance criteria are met. None was dropped. The simplifications are listed below.

## Assumptions

Where the acceptance criteria left gaps:

| Gap | Assumption |
|---|---|
| Who chooses the 5 "top rated" home products? | The owner picks them by hand, because the criteria say "I have chosen" |
| What is "top rated" in a category? | The best 2 by customer rating |
| What does search match? | Title, description and category, ignoring case. Every word must appear |
| What are the "contact details"? | Name and email are required. Phone and message are optional |
| What does an enquiry cover? | One product |
| What currency are prices in? | US dollars, because Fake Store does not say |
| When does the customer see "Thank you"? | Only once the mail server has accepted the email |

## Architecture

**One project, not a monorepo.** The website, server and shared contract sit in one package. Both
sides import `shared/` directly, with no workspace setup. The cost is one mixed dependency list.

**Rules live in services.** Routes handle HTTP, services hold the rules, and providers talk to the
outside world. Enquiries are checked in `EnquiryService`, not the route, so no caller can skip it.

**The contract is shared.** One set of Zod schemas gives both sides the same types, rules and error
wording. The browser's check is for convenience, and the backend checks everything again. The
website trusts the shape of successful replies, because the backend has already validated them.

**One container serves the website and the API.** That means one address, no cross-origin setup and
one thing to deploy. It is a standard container, so it could run on AWS ECS, with Amazon SES as the
mail server.

### Product provider
- `ProductProvider` is the interface, and `FakeStoreProductProvider` the only code that knows Fake
  Store. It converts everything to our own model and validates it on the way in and out.
- **"Missing" and "broken" are different.** Fake Store answers an unknown product with 200 and an
  empty body, which we treat as not found. Malformed data counts as an outage.
- **One malformed product is skipped and logged**, so it cannot take down the catalogue. If nothing
  is usable, the catalogue is reported as unavailable.
- **The provider returns every product, and the service filters them.** This is simple and works for
  any source. With thousands of products, search and paging would move into the provider.
- **Details come from the source's product endpoint, not the list**, because another source may
  return less in its list. The two can differ for up to a minute.

### Email provider
- `EmailProvider` has one method, `send`, which succeeds only if the message was accepted.
  `SmtpEmailProvider` is the only code that knows SMTP.
- **SMTP first**, because most email services support it. Changing service is often only a setting.
- **Sales can reply straight to the customer**, who is the Reply-To address. They are not the
  sender, because sending as their address would fail spam checks.
- **A mail login is only sent over an encrypted connection.** Without one, sending fails.

## Product rules

**Featured products** are 5 IDs in `server/config/featured.ts`, shown in that order. If one no longer
exists, it is left out and logged. It is not replaced, because the owner did not choose the
replacement. The IDs belong to Fake Store, so a new source needs new ones.

**Category ranking** is by rating, then number of reviews, then ID, so the order never varies. The
top 2 come first and the rest follow, with no repeats. The smallest categories have 4 products, so 2
leaves something in both sections.

**Search** is plain text matching over products already in memory.
- It matches parts of words. "pack" finds "backpack", but "men" also finds "women" and "elements".
- It does not rank results, correct spelling or know synonyms.
- A blank search asks for a term instead of showing everything.

## Email delivery

There is no database, so the email is the only record of an enquiry. That shapes the rest:
- **The customer waits while the email is sent**, up to 10 seconds for each step if the mail server
  stalls. A queue would be faster, but "Thank you" would then be a guess.
- **Accepted is not delivered.** The mail server could still lose or reject the message later.
- **A duplicate is possible.** If the connection drops just after the email is accepted, the customer
  sees an error and may send it again. The form says it "could not confirm" the enquiry was sent.
- **The customer gets no confirmation email.** The criteria ask only for a message on screen.

## Caching and timeouts

| What | Limit | Why |
|---|---|---|
| Fake Store request | 5 seconds | A slow source must not hang the site |
| Products and categories | 1 minute, 100 entries | Quick pages, with changes showing soon |
| Images | 1 hour, 50 images, also cached by the browser | They are large and rarely change |
| Each mail server step | 10 seconds | The library's own limits are minutes long |

The cache is one small class. It drops the oldest entry when full, and shares one load between
simultaneous requests. Errors and missing products are not cached, so the site recovers as soon as
the source does. Each running copy of the server has its own cache.

The website itself keeps no cache, so going back to a page loads its data again.

## Security

**The image proxy.** Fake Store's image links point to its own site, and the brief says the client must
not call it. So the backend fetches images:
- It accepts only a product ID, never an address.
- The address from the product data must match the configured scheme, host and port.
- It refuses redirects, SVG files, anything that is not an image, and anything over 5 MB.
- It trusts the image type the source declares. Browsers are told not to guess another.

**Enquiries.** Line breaks are refused in the name and email, and emails are plain text, so customers
cannot add recipients or markup. Requests are limited to 16 KB, and to 10 attempts per IP address
every 15 minutes, counting failures. Behind a load balancer, `TRUSTED_PROXIES` must be set, or all
customers share one limit.

**The browser** may only contact our own address in production, through a Content Security Policy.
Development has no such policy, because Vite's hot reload needs more freedom. Zod's code generation
is turned off, because the policy blocks it.

**Errors and logs.** Customers see a safe message, and the cause goes to the log. We log an enquiry's
reference and product, not the customer's details.

**The container** does not run as root and cannot change its own files. Its image includes only what
`.dockerignore` allows, so a new secret file stays out by default.

**Settings.** The server will not start without a sales inbox, because a wrong one would lose
enquiries silently. Docker Compose supplies one, which is safe because Mailpit catches everything.

## Smaller choices
- **`useApi`, not a data library.** One small hook covers loading, errors, retry and late replies. A
  library would earn its place once pages need to share cached data.
- **The search term lives in the address**, so searches can be shared and Back works.
- **React is a development dependency**, because it is built into the website and the server never
  loads it. `tsx` is a runtime one, because it runs the TypeScript server without a build step.
- **The health check covers only the app.** Including Fake Store or the mail server would restart a
  healthy app whenever one of them had a problem.
- **The name, colours and wording are placeholders** until the creative work is ready.

## Simplified or left out

| What | Why |
|---|---|
| Database | Nothing in the criteria needs one. The cost is described under Email delivery |
| Showing older products when Fake Store is down | Deferred to protect the time-box. Visitors see an error with a retry button |
| Automatic retry for slow images | A slow image shows "No image" until the page is reloaded. This was seen once during development |
| Browser tests in the test suite | The full journey was checked by hand in a real browser instead |
| Admin screen | A config file is enough for 5 products |
| Paging, login, cart, AWS setup | Not in the criteria |

Other limits: rate limits and caches are in memory, so they reset on restart and are not shared
between copies of the server. People on one internet connection share a rate limit. Details typed
into the form are lost if the customer reloads or leaves the page.

## With another day

In this order:
1. **Store enquiries before emailing them**, then send in the background with retries. This removes the
   biggest weakness, which is that the email is the only record.
2. **Cope better with a slow or missing product source:** retry an image once, and show the last good
   products during an outage.
3. **Automate the browser journey and run every check on each pull request.** Two faults passed every
   test and only appeared in a real browser.
4. **Improve search**, starting with matching from the start of words.
5. **Prepare for launch:** AWS deployment, stronger spam protection, and a shared rate limit.
