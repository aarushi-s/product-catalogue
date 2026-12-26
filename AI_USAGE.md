# AI usage

> Drafted by the AI from the working session. **The author must check it, complete the marked
> placeholders, and delete this note before submission.**

## Tools

- **Claude Code**, in the Claude desktop app, with **Claude Opus 5.6**. It wrote the code, tests and
  documents, and ran the checks.
- **[AUTHOR TO CONFIRM: any other AI tools used, for example to draft prompts]**

## How the work was directed

The author asked for questions and a plan first, then approved the work one stage at a time. Each
stage had a written specification, and the AI had to stop and report before the next one.

| File | Purpose |
|---|---|
| [`AGENTS.md`](AGENTS.md) | Rules for coding agents: boundaries, security, working style |
| [`CLAUDE.md`](CLAUDE.md) | Points Claude Code to `AGENTS.md`, so there is one set of rules |
| [`docs/PLAN.md`](docs/PLAN.md) | The approved plan and API |
| [`docs/STAGES.md`](docs/STAGES.md) | What each stage contained and how it was checked |

## Key prompts

Quoted from the session:

1. *"ask me questions before implementing anything and share the plan."* Nothing was built until the
   fourth version of the plan was approved.
2. *"Product data source, email provider and UI must be replaceable without major changes. Do not
   overengineer."* This led to the two provider interfaces and the single theme file.
3. *"Keep the shared contracts package only if it can be implemented without unnecessary monorepo
   configuration complexity."* The AI then proposed one project with a `shared/` folder instead.
4. *"Defer last-good-copy and local fallback mechanisms."* The AI had proposed both. The author cut
   them to protect the time-box.
5. *"Ensure a failed email never produces a successful response."* This set the central rule of the
   enquiry feature, which the service, API and form each have tests for.

## Decisions the AI influenced

The author approved the overall design. The AI proposed these details, which the author should be ready
to defend:

- Hand-picked featured products, but rating-based ranking in categories.
- **The 5 featured products themselves**, as examples. See `server/config/featured.ts`.
- Treating "product missing" and "product data broken" as different errors.
- One container for the website and API.
- Validating data from Fake Store twice: its format, then ours.
- Three safeguards beyond the specification: the `TRUSTED_PROXIES` setting, refusing to send a mail
  login without encryption, and refusing to start with half a mail login.
- The placeholder name, colours and wording.

## What the AI got wrong

| What went wrong | How it was found | What changed |
|---|---|---|
| An early plan sent Fake Store's image links to the browser, breaking the rule that the client never calls it | The AI re-planned against the author's written requirement and saw that the links point to Fake Store's own site | Images go through a restricted backend proxy |
| Zod tried to generate code on every page, which our security policy blocks. All tests passed | The AI read the browser console while checking the production build | The feature was turned off, and a test keeps it off |
| Tall pictures stretched their tiles, so the grid was uneven. All tests passed | The AI looked at the running site | Pictures no longer affect the tile's size |
| The server announced "localhost:3000", which is wrong in Docker, where the site is on 8080 | The AI read the container's log as a reviewer would | The message now gives only the port |
| The first cache kept an expired entry if reloading it failed, and needed type workarounds | The AI reviewed its own code before writing the tests | Expired entries are removed when read, and the workarounds are gone |
| No copy of the project was kept after Stage 0, so it cannot have its own commit | The AI noticed when the author asked for an honest commit history | Copies were kept from Stage 1, and the gap is recorded in `docs/STAGES.md` |

One issue came from the author running the site. The log they shared showed product images being given
up on after 5 seconds. The AI then timed 80 image downloads, and all took under 1.4 seconds, so it was
a brief slow spell. It is recorded as a known limit in `DECISIONS.md`.

**[AUTHOR TO ADD: anything you found or changed in your own review]**

The lesson: two of these faults passed every automated test. Looking at the real site mattered.

## How the work was checked

- **Tests with each feature:** 182 in total, using fakes instead of the internet.
- **Every stage:** tests, type check and production build.
- **Testing the tests:** in Stages 1 to 5, the AI broke the code in 6 ways per stage, on scratch
  copies, to see whether the tests noticed. They caught all 30.
- **Real services:** the live Fake Store API, real emails through Mailpit, and deliberately hostile or
  broken local servers.
- **A real browser:** the full journey, in the production build and in Docker, with a mail outage.
- **Author review:** the author reviewed the AI's report and approved each stage before the next.
