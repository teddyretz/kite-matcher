# FindMyKite - Agent Handoff

## What This Is
An independent kite buying advisor at **findmykite.com**. Helps kitesurfers match kites to their riding style, wind range, and weight; browse and compare models; inspect labeled review summaries; plan 2- or 3-kite quivers; and find in-stock used kites. Built with Next.js 15 (App Router), Tailwind CSS v3, TypeScript. Data is stored as per-kite JSON files in the repo (no CMS).

**Repo:** `teddyretz/kite-matcher`
**Deploy:** Vercel auto-deploys from `main` (auto-aliases to findmykite.com). Always open PRs from feature branches; never push directly to `main`.

---

## Stack

| Layer | Tech |
|---|---|
| Framework | Next.js 15.5.28 (App Router) |
| React | 19 |
| Styling / UI | Tailwind CSS v4 + HeroUI v3 (`@heroui/react`, `@heroui/styles`) |
| Data | Per-kite JSON files in `data/kites/` + daily used-kite feed `data/deals.json` (Zod-validated) |
| LLM | `@anthropic-ai/sdk` (`claude-sonnet-4-6`) for review synthesis |
| User reviews | Neon Postgres (`user_reviews` table, via `/api/reviews`) |
| CI | GitHub Actions (`.github/workflows/ci.yml` on PRs and `main`) |
| Deploy | Vercel |

---

## Architecture

### Routes

```
app/
  layout.tsx              <- server root (html/body/font, metadataBase, default OG)
  robots.ts               <- /robots.txt
  sitemap.ts              <- /sitemap.xml (static routes + /deals + brands + every kite slug)
  (frontend)/             <- all public pages
    layout.tsx            <- 'use client' nav layout, CompareProvider, CompareDrawer
    page.tsx              <- homepage (QuickKiteSearch + AdvisorMatcher)
    kites/page.tsx        <- browse catalog (server wrapper -> BrowseContent client, supports ?q=)
    kite/[slug]/page.tsx       <- detail (SSG via generateStaticParams + per-kite metadata + JSON-LD Product + quiver planner + used deals)
    quiver/page.tsx            <- mixed-model quiver builder (bar compatibility, wind overlap, matching used deals)
    deals/page.tsx             <- used deals hub (URL-synced filters, server wrapper -> DealsContent client)
    brand/[brand]/page.tsx     <- brand index pages
    results/page.tsx           <- advisor results (server wrapper -> ResultsContent client)
    compare/page.tsx           <- side-by-side comparison (server wrapper -> CompareContent client)
    compare/[matchup]/page.tsx <- static SEO head-to-head comparison pages (20 curated matchups)
    about/page.tsx
    not-found.tsx
    api/kites/route.ts    <- REST endpoint (used by CompareContext via fetch)
    api/reviews/route.ts  <- GET/POST rider reviews (Neon; validated, honeypot, 3/hour per hashed IP)
```

### Data Flow
- **Catalog source of truth:** `data/kites/<slug>.json` (89 active kites).
- **Used deals feed:** `data/deals.json` populated daily by `.github/workflows/fetch-used-deals.yml` via `scripts/fetch-used-deals.ts` across 6 Shopify kite shops.
- **Validation:** `lib/schema.ts` (Zod `KiteSchema`) and `lib/usedDeals.ts` (`UsedDealsFeedSchema`). `npm run validate-kites` (also runs as `prebuild`) blocks builds on any malformed file.
- **Server reads:** `lib/getKites.ts` and `lib/getUsedDeals.ts` read and cache in module scope. SSG bakes data into static HTML at build.
- **Runtime reads:** `app/api/kites/route.ts` reads from disk on demand (bundled via `outputFileTracingIncludes` in `next.config.mjs`).
- **Matching & Sizing:** `lib/matcher.ts` contains pure functions on `Kite[]` (`getUnifiedMatches`, `recommendKiteSizeRange`, `estimateSizeWindRange`, `recommendQuiver`). **Strict invariant:** `lib/matcher.ts` must never import or depend on reviews, brand identity, retailers, or used deals (enforced by unit tests).

### Key Files
- `lib/schema.ts` / `lib/types.ts` - Zod `KiteSchema` and TypeScript `Kite` interface (kept in sync).
- `lib/matcher.ts` - Unified 5-discipline matching engine, rider-weight sizing, and 2-/3-kite quiver planner.
- `lib/reviewers.ts` - Source registry (`independent`, `owner`, `retailer`, `brand`, `unverified`) and independence tier helpers.
- `lib/usedDeals.ts` / `lib/getUsedDeals.ts` - Pre-filtered second-hand marketplace links and daily shop feed loader.
- `lib/kiteSearch.ts` - Client-side catalog search used by `QuickKiteSearch` and `/kites?q=`.
- `scripts/process-reviews.ts` - Synthesizes `structured_review` + per-video `rating` and `summary` from YouTube transcripts via `claude-sonnet-4-6`. Strips em dashes and follows humanizer style rules.
- `scripts/ingest-independent-reviews.ts` - Matches new YouTube videos from `data/review-sources.json` against the catalog and downloads VTT captions via `yt-dlp`. (Note: GitHub Actions IPs can be gated by YouTube bot checks; run locally on a residential IP when needed.)
- `scripts/fetch-used-deals.ts` - Polls Shopify `/products.json` feeds from 6 shops and matches in-stock used kites to catalog slugs.
- `scripts/validate-kites.ts` - Validates every kite JSON against `KiteSchema` and reviewer attribution rules.
- `scripts/check-buy-links.ts` - Audits `buy_links` HTTP resolution across all kites.
- `data/kites.json` - Legacy single-array backup. Never edit; edit `data/kites/<slug>.json` instead.

---

## Data Rules (Do Not Break)
- **Discipline model:** `discipline_scores: { freeride, big_air, wave, foil, freestyle }` (0 to 100), plus `canopy_shape`, `bar_pressure`, and `flying_style`.
- **`reviews`:** Always an array. Two entry types:
  - `{ source: "youtube", reviewer, channel, video_id, excerpt, verdict, summary?, rating?, full_transcript? }`
  - `{ source: "forum", platform, thread_url, thread_title, posted, kite_year_discussed, owner_count, excerpt, summary, approved_by }` (shown as Owner Reports; never feeds ratings).
- **Source attribution:** Every YouTube channel must be registered in `lib/reviewers.ts`. `structured_review.sources` must use exact registered names, and `brand` sources can never feed ratings (`validate-kites` enforces this).
- **Construction flags:** Keep `aluula`, `brainchild`, and `teds_pick` intact. All Duotone kites use `bar_type: "high-y"`.
- **Copy hygiene:** Zero em dashes (`—`) in public UI copy, metadata, or kite summaries/reviews (enforced by `tests/public-data.test.ts`). Follow `.agents/skills/humanizer/SKILL.md`.
- **Never render `full_transcript` in UI.**

---

## Environment Variables

| Var | Required for | Purpose |
|---|---|---|
| `ANTHROPIC_API_KEY` | `npm run process-reviews` | `sk-ant-...` for `claude-sonnet-4-6` (stored in GitHub Actions Secrets for `review-synthesis.yml`) |
| `NEXT_PUBLIC_SITE_URL` | optional | Canonical URL base. Defaults to `https://findmykite.com`. |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | optional | Google Search Console verification meta tag |
| `DATABASE_URL` | optional | Neon Postgres for rider reviews. Without it the review form is hidden. |
| `REVIEW_IP_SALT` | optional | Salt for hashed IPs used to rate-limit review submissions |

The frontend builds and runs from the JSON files alone with no required env vars.

---

## Local Dev & Verification

```bash
npm ci
npm run dev                        # http://localhost:3000
npx tsc --noEmit                   # TypeScript check
npm run lint                       # ESLint
npm run validate-kites             # Zod + attribution check across all 89 kites
npm test                           # Unit + persona + public-data + deals test suite
npm run build                      # Full production build (runs validate-kites first)
npm run fetch-used-deals           # Refresh data/deals.json from Shopify shops
npm run ingest-independent-reviews # Fetch new YouTube transcripts locally
npm run process-reviews            # Synthesize structured_review via Claude Sonnet 4.6
npm run check-buy-links            # Audit buy_links HTTP status across catalog
```

---

## Do Not
- Render `full_transcript` in UI
- Import commercial, retailer, used-deal, or review modules inside `lib/matcher.ts`
- Change `reviews` from an array to an object
- Remove `aluula`, `brainchild`, or `teds_pick` fields
- Edit `data/kites.json` (legacy backup)
- Introduce em dashes (`—`) in UI copy or kite data
- Push directly to `main` or merge without passing `tsc`, `lint`, `validate-kites`, `test`, and `build`
