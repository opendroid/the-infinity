# CLAUDE.md — theinfinity.ai

Guidance for Claude Code (and humans) working in this monorepo. Read this first, every
session. Deeper context lives in [`/docs/PLAN.md`](docs/PLAN.md); the design source of
truth is [`/docs/design/handoff-v1/`](docs/design/handoff-v1/).

---

## 1. Product

**theinfinity.ai** is an *infinitely explorable concept graph for AI/ML.*

Every concept is a page with:

- a 30-second **intuition** you can read cold,
- a **depth toggle** — Intuition / Engineer / Math — over the same concept,
- an interactive **viz primitive** (token-stream, vector-space, loss-curve, …),
- **typed edges**: Requires ◂ / Unlocks ▸ / Adjacent ↔,
- a **trail**: the path you took through the graph, recordable and shareable.

Three principles, in priority order:

1. **Static-first.** Concept pages are pre-rendered at build time and served from the
   Firebase CDN — fast first paint, real SEO, near-zero idle cost. After hydration,
   islands call the Go API for navigation, mini-map, search, and trails. *The API is
   canonical; the static pages are a build-time cache.*
2. **Portfolio quality bar.** This is a learning project and a portfolio piece. Craft and
   cost discipline matter more than velocity or revenue. If a change would embarrass us in
   a code review with a stranger, it isn't done.
3. **The graph never dead-ends.** Every page offers a next pull of the thread.

---

## 2. Stack

| Surface | Choice |
|---|---|
| `/web` | Astro + TypeScript, React islands (viz primitives, depth toggle, trail, mini-map), Tailwind |
| `/api` | Go on Cloud Run — `net/http` + [chi](https://github.com/go-chi/chi), distroless container, scale-to-zero |
| Data | Firestore (Native mode): `concepts` (published from git) · `trails`, `concept_requests`, `concept_reviews`, `counters` (runtime — [ADR-0004](docs/adr/0004-runtime-collections.md)) |
| Hosting | Firebase Hosting (Blaze) — CDN + TLS. `/api/**` rewrite → Cloud Run service `api` (no GCLB) |
| Region | `us-west1` for Cloud Run and Firestore |
| Domain | `theinfinity.ai` — registered at GoDaddy, A records pointing at Firebase since the cutover ([#65](https://github.com/opendroid/the-infinity/issues/65)). `the-infinity-ai.web.app` still serves the same site and canonicals to it |

React is for **islands only** — interactive primitives. Everything static stays Astro.
Do not reach for a client-side router, a global store, or SSR; if you think you need one,
open an ADR first.

---

## 3. Content-as-code

Concept nodes are **JSON files in `/content/nodes/`**, one per concept, version-controlled
alongside the code. They are not authored in a CMS and not edited in the Firestore console.

- Every node validates against [`/content/schema/node.schema.json`](content/schema/) — CI
  fails the PR if it doesn't.
- **Trust tiers are semantic and encoded in color everywhere:**
  - `verified` — merged to `main` after human review. **A merge is the act of verification.**
  - `frontier` — generated, cited, and awaiting that review.
- On merge to `main`, CI syncs `/content/nodes/**` → Firestore. Firestore is downstream of
  git, always. To fix content, change the JSON and open a PR.
- **Never call a paid LLM API from application code, CI, or scripts.** Content generation
  runs through Claude Code on the Max subscription as an authoring-time workflow. There is
  no inference in the request path, no API key in the runtime, and no per-request model
  cost. This is a hard constraint, not a preference.

---

## 4. Standards

**Every change ships as a PR against `main` with CI green.** No direct pushes to `main`;
`main` is protected. Squash-merge; the PR title is the commit message.

"CI green" is enforced, not a convention: the `protect-main` ruleset requires `web`,
`api`, `contracts`, and `pr title` to pass before a merge. See
[`/.github/workflows/README.md`](.github/workflows/README.md).

### Commits — [Conventional Commits](https://www.conventionalcommits.org/)

```
feat(web): add depth toggle island
fix(api): propagate context deadline to Firestore reads
chore: bootstrap monorepo
```

Types: `feat` · `fix` · `chore` · `docs` · `refactor` · `test` · `ci` · `content`.
Scopes: `web` · `api` · `content` · `infra` · `docs`.

### Go (`/api`)

- **`golangci-lint` clean** — no `//nolint` without a comment explaining why.
- **Table-driven tests** for every handler and every exported function with branching.
  Name cases; assert on behavior, not on log output.
- **Wrapped errors**: `fmt.Errorf("fetching concept %s: %w", id, err)`. Sentinel errors via
  `errors.Is` / `errors.As`. Never discard an error with `_`; never `panic` in a handler.
- **Context propagation**: `ctx context.Context` is the first parameter of anything that
  does I/O, threaded from the request all the way to the Firestore call. No
  `context.Background()` below `main`.
- Handlers return **structured errors** matching `/docs/openapi.yaml` — never a bare string.
- Storage sits behind an interface so handlers unit-test against a fake, no emulator.

### TypeScript (`/web`)

- **`strict: true`**, plus `noUncheckedIndexedAccess`. No `any`; use `unknown` and narrow.
  `@ts-expect-error` needs a reason on the same line.
- **ESLint is the arbiter** — `npm run lint` runs at `--max-warnings 0`, so a warning is an
  error, and it is a required check. There is deliberately no formatter: match the file
  you are in rather than reformatting it.
- Ship the smallest island that does the job. Prefer CSS over JS, and static over island.
- Accessibility is not optional: semantic landmarks, real focus states
  (`outline: 2px solid var(--thread)`, offset 2 — teal only when the focused element is
  itself violet), `prefers-reduced-motion` respected on every animation, and color never
  the sole carrier of meaning — tier badges carry text too.

### Shell (`/infra`)

- Scripts run under **zsh or bash** — `zsh -n` and `bash -n` both clean. The usual
  offender is `read -rp`, which is bash-only; print the prompt and use a bare `read`.
- `set -euo pipefail` at the top. Check before you create, so a partial run resumes.
- Anything needing a browser stops and says what to click. Do not fake it.

### Content (`/content`)

- Node `id` is a kebab-case slug and is the URL: `speculative-decoding` → `/c/speculative-decoding`.
- Edges may only reference node ids that exist or are planned in the same PR.
- `citations` are real, resolvable links, and `check:citations` fetches every one —
  **weekly, not on your PR**, because arxiv.org asks 15s between requests and 485 papers at
  that rate is two hours ([ADR-0020](docs/adr/0020-link-checking-is-two-jobs.md)). The
  structural half still runs anywhere and catches an invented id immediately. No invented
  references.
- A primary source that predates arXiv goes in `origin`, not `citations`
  ([ADR-0013](docs/adr/0013-primary-sources-that-predate-arxiv.md)). It carries no URL — a
  DOI is an identifier, not a link — and it is never fetched. `origin` names where an idea
  came from; `citations` is what a reader can go and read today, and every node still needs
  at least one of those.
- A talk, explainer, course page or book chapter goes in `explainers`, which is neither
  ([ADR-0017](docs/adr/0017-teaching-resources-are-not-citations.md)). **Three source
  fields, three jobs**: `citations` is evidence for the claims, `origin` is where the idea
  came from, `explainers` is where to go and be taught it. Optional, and absent on most
  concepts — a canonical talk exists for `attention` and not for `fisher-weighted-merging`,
  and attaching one anyway is the invented reference rule wearing a different field name.
  `check:explainers` verifies each one and, for a video, checks the recorded title and
  author against what YouTube reports.
- `en.wikipedia.org` is on the `explainers` allowlist as a **last resort**
  ([ADR-0019](docs/adr/0019-an-encyclopedia-article-is-a-teaching-resource.md)) — used only
  where nothing with a named author covers the concept or its domain, which is true of
  privacy, fairness, causality and model merging. Where both exist the named author wins.
  Nothing checks this; it is a review question.

---

## 5. Design tokens

The source of truth is [`/docs/design/handoff-v1/`](docs/design/handoff-v1/) — all five
routes at implementation fidelity, plus [`tokens.css`](docs/design/handoff-v1/tokens.css)
and [`tokens.json`](docs/design/handoff-v1/tokens.json). When Tailwind lands in `/web`,
its theme is **generated from `tokens.json`** — never re-typed by hand, never drifted.
The table below is the palette in full; the spacing, radius, and type scales live in
`tokens.json` and are not duplicated here.

`mockups.html` is the earlier exploration, superseded. Where the two disagree, the
handoff wins.

### Palette

| Token | Hex | Role |
|---|---|---|
| `void` | `#0B0E1A` | Page background — deep indigo, **never pure black** |
| `nebula` | `#151A2E` | Panel surface |
| `nebula-2` | `#1C2240` | Raised surface |
| `starlight` | `#E9EBF8` | Primary text |
| `dust` | `#8B91B3` | Secondary text |
| `thread` | `#8F7BFF` | Interactive, edges, the thread — signal violet |
| `verified` | `#E5B54A` | Trust tier: verified — gold |
| `frontier` | `#5FD4C4` | Trust tier: frontier / new growth — teal |
| `line` | `#262D4E` | Borders, dividers |

**Three rules govern every surface. Everything else follows from them:**

1. **Node color always encodes trust tier** — gold verified, teal frontier, on graphs,
   edge links, mini-maps, trail stops, badges, OG cards. No exceptions.
2. **`thread` violet is the only interactive color** — links, edges, buttons, focus
   rings, the thread itself. Gold and teal are never buttons, links, or emphasis; they
   carry meaning, not attention.
3. **Glow is rationed** — at most one glowing element per screen, reserved for the
   primary action or the thread. On the landing page that is the search field and
   nothing else.

The handoff's *Anti-patterns — reject on sight* list is what violating these looks like.
Read it before writing CSS.

### Type

| Family | Use |
|---|---|
| **Unbounded** (400/600/800) | Display — wordmark, page H1/H2. Sparingly. |
| **Schibsted Grotesk** (400/500/700) | Body copy, buttons, UI text |
| **JetBrains Mono** (400/600) | Labels, data, edge types, eyebrows, counts, URLs |

Mono is for anything machine-flavored — uppercase, `letter-spacing: .16em–.18em`, 10–12px.

### Signature

**The thread**: one continuous line running through the landing lemniscate, the trail
ribbon on the concept page, and the shared-trail page. It is the product's one visual
idea. Any new surface must answer: *where does the thread run here?*

Widths are per-route, not global — see the handoff. The concept page is a
`1fr 288px` grid collapsing to one column under 760px; body copy is capped at 62ch.

**Motion**: exactly one animation ships — a ~3.2s opacity pulse on frontier nodes and
frontier badge dots, staggered so they don't beat in unison, inside
`prefers-reduced-motion: no-preference`. Nothing else animates. Note that nothing currently
*does*: with every concept verified the pulse has nothing to render on, so the site ships
still ([ADR-0015](docs/adr/0015-an-empty-frontier-is-a-state.md)). The code is waiting on
the next seeded node, not broken.

---

## 6. Layout

```
/web        Astro + TypeScript frontend
  firebase.json  Hosting config: /api/** → Cloud Run
/api        Go service for Cloud Run
  cmd/server     the API
  cmd/publish    git → Firestore, on merge to main
/infra      setup.sh — GCP + Firebase foundations
            cicd.sh  — the workload identity federation CI deploys through
/content
  /nodes    concept node JSON, one file per concept
  /schema   JSON Schema for nodes
  derived.golden.json   derived, not authored — the fixture /api and /web share
  explainers-dismissed.json  concepts searched, read, and found to have no video
                             worth attaching — with the reason (#439)
/docs
  PLAN.md         the build plan — phases, milestones, budget
  prompt-pack.md  sequenced Claude Code session prompts
  /design
    handoff-v1/     the design source of truth — 5 routes, tokens, components, API
    mockups.html    earlier three-screen exploration, superseded
  /adr      architecture decision records
  /audits   screens a person confirms row by row — figure captions against their templates (#559)
/.github
  pull_request_template.md
  /workflows  ci.yml — every PR · deploy.yml — merge to main
```

---

## 7. Commands

*Filled in as tooling lands — each phase adds its row. This is the working set, not an
inventory: `make help` lists the Makefile's remaining targets (`cover`, `fmt`, `tidy`),
and `npm run preview` is Astro's own. Everything a session is expected to reach for is
here.*

| Command | What it does |
|---|---|
| `./infra/setup.sh` | Create the GCP project, Firestore, Artifact Registry, runtime service account, and budget alerts. Re-runnable; stops at the two console steps. |
| `./infra/backups.sh` | Weekly Firestore export to Cloud Storage of `trails`, `concept_requests`, `concept_reviews` — the three collections that exist in Firestore **alone** (ADR-0002). The graph is safe in git; a lost trail is a shared URL that 404s forever. Re-runnable |
| `./infra/restore-drill.sh` | Proves the newest export restores, quarterly (Feb, May, Aug, Nov), from Cloud Shell (#557): triggers the weekly export, imports it into a throwaway `restore-drill-<yyyymmdd>` database, compares each collection's count and first document with live, and deletes the scratch database on any exit. **It never writes to `(default)`**: every create, import and delete line names `--database=restore-drill-…`, and `bash infra/restore-drill.test.sh` fails on one that does not. `--dry-run` prints every gcloud and curl command and runs none; `--keep` leaves the scratch database. The test needs no GCP. The row a pass prints goes in `infra/README.md`'s Restore drill log |
| `./infra/cicd.sh` | Create the workload identity federation CI deploys through, and print the two repository variables to set. Re-runnable. |
| `./infra/verify-deploy.sh` | What the live site must be true of after a deploy (#542) — the apex over HTTPS, the `www` 301, `/api/v1/stats` **through the domain** rather than the Cloud Run URL, no `X-Robots-Tag` on `/`, `robots.txt`, `noindex` on `/t/**`, the sitemap's `<url>` count against the nodes, and the Cloud Run service's identity, `maxScale` and rate limits. `deploy.yml`'s `verify` job runs it after every deploy; it also runs by hand against any origin. **Every expected value is an environment variable reaching exactly one check**, which is what makes each one sabotage-able — it fails on the first miss, so a shared knob could never be used to watch a later check fail. `--http-only` skips the two gcloud checks and says loudly that it did. `bash`, not `zsh` like its siblings, because it runs unattended on a CI runner |
| `cd web && npm install` | Install web dependencies (first run only) |
| `cd web && npm run dev` | Astro dev server on `:4321`. Regenerates design tokens first. |
| `cd web && npm run build` | Static build to `web/dist` |
| `cd web && npm run typecheck` | `astro check` |
| `cd web && npm run lint` | ESLint, zero warnings tolerated |
| `cd web && npm test` | Vitest — graph derivation, node-shape invariants, schema rejection cases |
| `cd web && npm run perf` | Gzipped JavaScript per route against [`perf-budget.json`](web/perf-budget.json). Needs a build first. `-- --update` refreshes the recorded measurements and leaves the budgets alone; `-- --set-budgets` moves them, which is a decision the commit message has to justify |
| `cd web && npm run smoke` | The browser smoke test — drives the built site in Chromium with the API stubbed. Needs a build first, like `perf`. `SMOKE_CHROMIUM=<path>` uses a browser that is already there instead of one Playwright would download ([ADR-0016](docs/adr/0016-a-browser-smoke-test.md)) |
| `cd web && node scripts/engine-probe/routes.mjs` | **Runs on a laptop, not here** — drives real Safari or real Firefox through the five routes and the checks a DOM probe cannot make ([#497](https://github.com/opendroid/the-infinity/issues/497)). `interactions.mjs` is the second half. Needs a WebDriver server for the engine — `safaridriver -p 4444`, or `geckodriver --port 4444` with Firefox itself installed — and `BROWSER=firefox` selects Gecko. **Deliberately not in CI**: ADR-0016 decided a browser matrix buys install time and flakiness for a static site, so `npm run smoke` remains the automated check and this is the manual pass a person re-runs after a change that could differ by engine. Read-only — it never submits `/request` or activates "Copy link", because both write to Firestore. Screenshots land in `web/probe-shots/`, gitignored. See [`scripts/engine-probe/README.md`](web/scripts/engine-probe/README.md) |
| `cd web && npm run validate:content` | Nodes against `node.schema.json`, plus the cross-field invariants |
| `cd web && npm run check:citations` | Every citation resolves. **A ~2h job**: all 485 papers are on arxiv.org, which asks 15s between requests, so it runs weekly from `links.yml` and never on a PR ([ADR-0020](docs/adr/0020-link-checking-is-two-jobs.md)). `-- --offline` does the structural half and says plainly that nothing was resolved; `-- --fast` skips delayed hosts, which here is all of them. **`-- --identity`** asks a different question — is the paper at this id the one the node names — by comparing each stored title with arXiv's own through the export API, twenty requests of at most 25 ids, at least three seconds apart, one that times out or errors (throttling aside) asked again after a 10 s backoff and then split in half until only a paper failing on its own goes unchecked ([#576](https://github.com/opendroid/the-infinity/issues/576)), and no request starting after a 15-minute run deadline, so every paper not yet asked is reported unchecked and the report still prints inside the step's 20 ([#579](https://github.com/opendroid/the-infinity/issues/579)); exact passes, ≥ 0.90 Levenshtein similarity warns, anything else fails with a `candidate:` id from arXiv's title search ([#558](https://github.com/opendroid/the-infinity/issues/558)). Also weekly from `links.yml`, never on a PR |
| `cd web && npm run check:explainers` | Every `explainers` entry resolves, and every video's title and author match what YouTube reports ([ADR-0017](docs/adr/0017-teaching-resources-are-not-citations.md)). `-- --offline` does the structural half only. A host answering **429 or 503** is reported as *unverified* and exits 2, never as a dead link — rate limiting is not a broken reference ([#408](https://github.com/opendroid/the-infinity/issues/408)). So is a host where **every page answered 403 or got no answer at all**, with at least two 403s, named once as a refusal the way [#408](https://github.com/opendroid/the-infinity/issues/408) reads throttling — d2l.ai refusing GitHub's runners on 28 Nov 2026 was not 46 dead pages — while a lone 403, or a 403 on a host whose other pages answer, stays a dead link ([#577](https://github.com/opendroid/the-infinity/issues/577)). A page with no response, or a 429/503 after the retries, neither breaks a refusal nor counts toward it, and is listed under it with its own verdict ([#586](https://github.com/opendroid/the-infinity/issues/586)). A **video whose owner disabled embedding** answers oEmbed with 401 while the video is public, so it is checked against the Data API's `videos.list` instead — same guarantee, title and author still YouTube's own, and an empty `items` is the deletion ([#493](https://github.com/opendroid/the-infinity/issues/493)). That needs `YOUTUBE_API_KEY`, which `links.yml` passes; without it those entries are reported as *unverifiable* and exit 2 rather than as invented. **`links` treats *unverified* as a warning and *dead* as a failure** ([#591](https://github.com/opendroid/the-infinity/issues/591)): it passes `-- --warn-unverified`, which turns every exit 2 into exit 0 plus one `::warning title=explainers unverified::` annotation naming the hosts, while a dead or wrong link still exits 1. Without the flag nothing changes. **`-- --offline` is what CI runs** ([#489](https://github.com/opendroid/the-infinity/issues/489)) — the structural half, no network at all, so an invented url or a disallowed host still fails your PR immediately while an unreachable host cannot. The network half runs weekly from `links.yml`, which already ran it in full. `-- --fast` skips hosts publishing a crawl-delay and names what it left unchecked; today that is nothing |
| `cd web && npm run fetch:abstracts` | Every cited paper's arXiv title and abstract, to `citation-abstracts.json` (gitignored), for the citation screens #582/#583 ([#581](https://github.com/opendroid/the-infinity/issues/581)). **Runs from `citation-abstracts.yml`, by hand only**, which uploads the file as the 30-day artifact `citation-abstracts`; this sandbox cannot reach arXiv. Same client as `check:citations --identity`, imported, not copied. Exits 2, with a reason per ref under `missing`, when any ref has no abstract. **Calls no LLM** |
| `cd web && npm run find:videos -- search` | **Runs on a laptop, not here** — finds candidate `kind: video` explainers through the YouTube Data API ([#384](https://github.com/opendroid/the-infinity/issues/384)). Needs `YOUTUBE_API_KEY`; the free tier is 100 searches/day, so it checkpoints and resumes — and stops after three consecutive rate-limit refusals rather than spending the rest of the budget one refusal at a time ([#429](https://github.com/opendroid/the-infinity/issues/429)): those targets are never marked done, so the next run picks them up. Searches the 117 domains by default, `--concepts` for all 482, `--redo-empty` to retry targets that found nothing after a scoring change ([#386](https://github.com/opendroid/the-infinity/issues/386)) — **skipping any that have since gained a video**, because a target can reach "done with nothing" from an early pass and be answered by a later one, and re-asking the 24 in that state cost a quarter of a day ([#499](https://github.com/opendroid/the-infinity/issues/499)), `--redo id,id` to re-query named targets whatever their state — which is what a query change needs, since a target that found the *wrong* video counts as productive and `--redo-empty` skips it ([#403](https://github.com/opendroid/the-infinity/issues/403)). A concept's query carries its declared neighbours, the way a domain's carries its sample concepts ([#504](https://github.com/opendroid/the-infinity/issues/504)) — `Throughput Continuous Batching Tail Latency explained`, not `Throughput machine learning explained`, which was answered with the same generic Fireship video as three other concepts; **the neighbours steer the search and never enter the score**, because a neighbour is a different concept with its own page. A target that keeps nothing now says which of the two things happened — nothing returned, or things returned and none cleared the threshold, with the term that rejected the best one ([#503](https://github.com/opendroid/the-infinity/issues/503)); 30 concepts were dismissed as the first when they were the second. **When the narrow query comes back empty the run falls back to `${title} machine learning explained` and says `widened`** ([#514](https://github.com/opendroid/the-infinity/issues/514)) — six technical terms is too specific a question for YouTube, and #504's first real run had 12 of 30 targets return nothing where all 30 had returned five before. The fallback is the old query rather than a cleverer middle rung because the old query is *measured*, so it cannot regress anything; only an **empty** result earns the retry, since candidates that merely scored badly have been answered. When that term is the **view floor**, the candidate is written to a `floored` list beside `candidates` rather than deleted ([#505](https://github.com/opendroid/the-infinity/issues/505)): `WEIGHTS.unwatched` is 0.45 against a 0.35 threshold, so nothing from an untrusted channel under 500 views can pass however exactly its title matches — a gate, not the demotion #395 describes, and it hid a USENIX NSDI talk and a Mech Interp lecture. **A floored entry is not a candidate**: it never enters the pick list and never makes a target count as productive, so `--redo-empty` still retries it. Some of what lands there is AI slop and some is a conference talk nobody found, and nothing mechanical can tell which — which is why it is a list a person reads rather than a weight someone tunes. A candidate whose title misses a word **unique to the concept** across all 482 titles is reported as `missing "planning"` and **its score is untouched** ([#515](https://github.com/opendroid/the-infinity/issues/515)) — that is how a Mixture-of-*Experts* video came top for `mixture-of-depths`, matching on {mixture, of}. As a *filter* the same rule rejects 16 of the 224 concept videos already picked and merged, including 3Blue1Brown on `bayesian-inference` and Robert Miles on `deceptive-alignment`: good teaching videos paraphrase, so title overlap cannot tell a sibling concept from a paraphrase of the right one. It warns; the reader decides. It emits candidates for a human to pick — it never writes `content/nodes/**`. `verify picks.json` then turns picks into entries whose title and author are oEmbed's own strings, so `check:explainers` agrees with them by construction. **`dismiss dismissed.json`** records the fourth state the checkpoint could not express ([#437](https://github.com/opendroid/the-infinity/issues/437)) — searched, read, and nothing worth attaching — with a required reason per target, so a later pass knows whether a different query might help or whether no video exists at all. It writes [`content/explainers-dismissed.json`](content/explainers-dismissed.json), which is **committed** ([#439](https://github.com/opendroid/the-infinity/issues/439)): `done` and `candidates` are caches a re-search rebuilds, and a dismissal is judgment nothing regenerates. `--redo-empty` then leaves those alone; `--redo <id>` still re-queries one by name, because a dismissal is a judgment rather than a tombstone |
| `cd web && npm run validate:openapi` | `redocly lint` on `/docs/openapi.yaml` — zero warnings tolerated |
| `cd api && make run` | Run the API locally on `:8080` (needs `GOOGLE_CLOUD_PROJECT`) |
| `cd api && make test` | Table-driven tests, with the race detector |
| `cd api && make test-emulator` | The same, plus the Firestore round-trip suite (starts an emulator) |
| `cd api && make lint` | `go vet`, `gofmt` check, `golangci-lint` |
| `cd api && make vuln` | Known vulnerabilities in code paths this service actually reaches, via the pinned `govulncheck`. Needs network access to `vuln.go.dev` |
| `cd api && make check` | Lint and tests together — the gate you can run offline. **Not everything CI runs**: it also runs `make vuln`, the Firestore emulator suite, `go build`, and a docker build of the image |
| `cd api && make docker-build` | Multi-stage distroless nonroot image |
| `cd api && make publish` | Sync `/content/nodes` → Firestore (needs `GOOGLE_CLOUD_PROJECT`) |
| `cd api && make queues` | Print pending flags and concept requests, oldest first. Read-only |
| `cd api && make analytics` | What readers did, from the Firebase Hosting request log — top concepts, crawler share, the cache-hit ratio that is the static-first claim measured — reported **separately for pages and for hashed assets**, because `firebase.json` caches them to opposite policies and one blended number answers neither ([#427](https://github.com/opendroid/the-infinity/issues/427)) — plus **landing** — of the readers who arrive at `/`, how many submit the form and how many make no onward request, which is the number [ADR-0023](docs/adr/0023-the-landing-search-is-a-form.md) named as the condition for reopening [#473](https://github.com/opendroid/the-infinity/issues/473) and could not produce until [#484](https://github.com/opendroid/the-infinity/issues/484) — and concept-to-concept moves split two ways: **edges pulled** (a reader followed a declared edge) and **jumped, no edge** — pairs the readership connected and the graph does not, which are candidate edges ([#426](https://github.com/opendroid/the-infinity/issues/426)). **Every section carries its denominator** — an empty jump list reads as "0 of N moves", because 0 of 40 and 0 of 4,000 are different claims about the graph ([#482](https://github.com/opendroid/the-infinity/issues/482)); and landing figures are *requests, not sessions*, since the log carries no session id. Telling them apart needs the node corpus, so it reads `-nodes` (default `../content/nodes`) through the same `internal/publish` derivation the API publishes. Read-only, and no analytics JavaScript ships to anybody ([ADR-0011](docs/adr/0011-analytics-from-request-logs.md)). Needs Cloud Logging linked and credentials. `ANALYTICS_DAYS=30 make analytics`, or `go run ./cmd/analytics -top 25`; `-days` is capped at 30 because that is the log bucket's retention |
| `cd api && make golden` | Regenerate `content/derived.golden.json` after a content change |
| `cd web && firebase deploy --only hosting` | Deploy the built site |

**The concept index is two routes** ([ADR-0024](docs/adr/0024-a-domain-is-a-route.md)). `/concepts` is a directory of the 47 domains; `/concepts/<domain>` lists that domain's concepts. Both derive from `domain[0]` through `directory()`, never a hand-kept list — `domainRoutes` **throws on a slug collision**, because the alternative is one domain quietly vanishing from the site while the card still counts it. Both are island-free, and `lib/siteindex` feeds the domain routes to `sitemap.xml` and `llms.txt` from that same walk. The split took `/concepts` from 37,379 to 5,040 gzipped bytes; the route that grows with the graph is now `/concepts/*`.

**The Tailwind theme is generated, not written.** `web/scripts/generate-tokens.mjs` reads
[`tokens.json`](docs/design/handoff-v1/tokens.json) and emits `src/styles/tokens.generated.css`,
which is gitignored so committed source cannot drift from the handoff. It runs from
`prebuild`, `dev`, and `typecheck`. No hex value belongs in hand-written source.

**Content loads from `/content` via `node:fs`, resolved from `process.cwd()`** — not from
`import.meta.url`, which points at the bundled chunk during `astro build` and fails only
there, never in dev.

**Deploying the API** is `gcloud run deploy` with flags that matter — see
[`/infra/README.md`](infra/README.md). Two are load-bearing: `--service-account`, without
which Cloud Run silently falls back to an Editor-privileged default identity, and
`--max-instances`, which is what actually bounds the bill.

**The API serves under `/api/v1`, not `/v1`.** Firebase Hosting rewrites preserve the full
path, so the `/api` prefix reaches the service. See [ADR-0001](docs/adr/0001-infrastructure.md).

**One derivation, two implementations, one fixture.** `api/internal/publish` computes what
the API serves; `web/src/lib/graph.ts` computes what the static pages render. Both must
turn the same nodes into the same graph, and both are checked against
[`content/derived.golden.json`](content/derived.golden.json) — regenerated with
`cd api && make golden`, never hand-edited. Change one side's derivation and the other
side's test fails, which is the entire point: a reader must never see a page whose edge
list and mini-map describe different graphs.

**CI is `.github/workflows/ci.yml`; deploys are `deploy.yml`.** The Firestore round-trip
tests only run in CI — they skip without `FIRESTORE_EMULATOR_HOST`, so `go test ./...`
stays one command locally. **CI authenticates to GCP with workload identity federation. No
JSON service-account keys, ever**, and `deploy.yml` stays inert until `./infra/cicd.sh` has
run and its two repository variables are set.


---

## 8. Working agreement

- **Read `CLAUDE.md` and `/docs/PLAN.md` at the start of every session.**
- **Every commit references an issue.** File the issue first — it is where the problem and
  the acceptance criteria get stated — then reference it from the commit and the PR
  (`Refs #12`, or `Closes #12` when the PR completes it). No issue, no commit; a change
  worth making is worth being able to find the reasoning for later.
- One prompt = one session; one subsystem at a time. `/compact` when a session runs long.
- **Plan before implementing.** Restate the task, list files you'll touch, flag design
  decisions. In an interactive session, wait for a human OK on anything non-obvious. On an
  issue labelled `agent:ready`, the acceptance tests are that OK: a decision they don't
  cover goes on the issue as a question comment, and that item stops.
- **A wrong PR is fixed at its cause, not in its branch.** Rewrite the acceptance test, add
  a sabotage row, add a one-line rule here, or write an ADR, then relabel the issue
  `agent:ready`. Hand edits to a `claude/` branch are for typos and outages; an outage fix
  gets an issue for the test that would have caught it.
- **Smallest change that satisfies the acceptance criteria.** No opportunistic refactors
  riding along in a feature PR.
- Subagents are **reviewers and test-runners only** — never parallel builders on one issue.
  For genuinely independent work, use `git worktree` and a second session.
- **Do not merge your own PR.** Open it, summarize what a review flagged and what you fixed,
  and stop.
- Any decision that is hard to reverse — a new dependency, a data-model change, a serving
  strategy — gets an ADR in `/docs/adr/` before the code.
