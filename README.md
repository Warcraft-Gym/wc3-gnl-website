# Warcraft 3 Gym

The website of the Warcraft 3 Gym community at **https://warcraft-gym.com**:
free Warcraft III guides and build orders for every race, the community, and
the **Gym Newbie League (GNL)**. It replaces the WordPress site and deploys
on **Vercel**.

- **Framework:** Next.js 16 (App Router, React 19, TypeScript, Turbopack)
- **Styling:** Tailwind CSS v4 with a Blizzard-style design system in
  `src/app/globals.css` (Cinzel display type, gold accents, painted key art,
  riveted section dividers)
- **Content:** [Sanity](https://www.sanity.io/) for guides, build orders and
  news, with the Studio embedded at `/studio`
- **League data:** the [FastAPI backend](https://github.com/Warcraft-Gym/wc3-gym-backend),
  read server-side; an optional service token never reaches the browser
- **Fallback:** every data source falls back to bundled fixtures, so local
  dev and preview deployments work with no secrets configured
- **Desktop overlay:** lives at [`Warcraft-Gym/wc3-gym-overlay`](https://github.com/Warcraft-Gym/wc3-gym-overlay),
  a Tauri app that floats a build order over the game; see
  [`docs/overlay.md`](docs/overlay.md)

## Getting started

```bash
pnpm install
cp .env.example .env.local   # optional, the site runs on fixtures without it
pnpm dev                     # http://localhost:3000
```

`pnpm build` for a production build, `pnpm start` to serve it, `pnpm lint`
for ESLint.

## What is on the site

| Route | What | Source |
| --- | --- | --- |
| `/` | Homepage: learn by race, build orders, community, news, the GNL | all of the below |
| `/learn`, `/learn/<category>` | Guide hubs per race and topic; the new-players hub renders the full handbook | Sanity `guide` |
| `/learn/guide/<slug>` | A guide, with its play-along build order when one was transcribed from it | Sanity `guide` + `buildOrder` |
| `/learn/builds`, `/learn/builds/<slug>` | Build orders with filters, a step table and a play-along clock | Sanity `buildOrder` |
| `/learn/builds/submit` | Public submission form, fillable from a replay, a W3Champions match or the overlay's export; submissions land in the Studio as pending drafts | server action, write token |
| `/learn/creep-routes`, `/learn/creep-routes/<slug>` | Creep routes with filters, a clickable map and an ordered stop table (no timings) | Sanity `creepRoute` + `creepMap`, fixture fallback |
| `/learn/creep-routes/submit` | Public click-to-author route editor; submissions land in the Studio as pending drafts | server action, write token |
| `/blog`, `/blog/<slug>` | News | Sanity `post` |
| `/gnl/*` | Schedule, standings, teams, players, ladder, fantasy, rules, about | FastAPI |
| `/about` | About the Gym | code |
| `/tools`, `/tools/overlay` | Community tools (editor-managed) and the Gym's overlay | Sanity `tool` + code |
| `/api/builds`, `/api/builds/<slug>` | Public JSON API for the overlay and anyone else | Sanity |
| `/api/creep-routes`, `/api/creep-routes/<slug>` | Public JSON API for creep routes (filterable by `race`/`vs`/`map`/`level`) | Sanity `creepRoute`, fixture fallback |
| `/api/creep-maps`, `/api/creep-maps/<slug>` | Public JSON API for creep-map catalogues | Sanity `creepMap`, fixture fallback |
| `/api/replay-import` | Turns a `.w3g` replay or a W3Champions match into build drafts for the submit form | overlay's parser, server-side |
| `/studio` | Sanity Studio for editors | Sanity |

The Player Dashboard button links to the separate dashboard app
(`https://wc3-gym-frontend.vercel.app`, `DASHBOARD_URL` in `src/lib/links.ts`).

## Architecture

```text
Vercel (this app, Next.js)
├─ Learn, builds, creep routes, news   ──  Sanity (Studio embedded at /studio)
├─ GNL pages                           ──  FastAPI backend (server-side, optional bearer)
├─ /api/builds, /api/creep-routes,
│  /api/creep-maps                     ──  public JSON for the desktop overlay and others
└─ Fixtures                            ──  used whenever a source is unconfigured or fails
```

- **League data seam:** every GNL read goes through `src/lib/api/gnl.ts`,
  which maps backend payloads onto UI types and falls back to fixtures. See
  [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).
- **Content:** guides, build orders and posts are read through
  `src/lib/learn`, `src/lib/builds` and `src/lib/content`, each with a fixture
  fallback. Sanity reads are cached for a day (`src/lib/content/cache.ts`);
  pressing Publish in the Studio, or the Sanity webhook, purges them within
  seconds of an edit.
  See [`docs/content.md`](docs/content.md).
- **Build orders:** submission flow, review in the Studio, the icon set, the
  JSON API and the transcription scripts. See
  [`docs/build-orders.md`](docs/build-orders.md).
- **Creep routes:** the map-catalogue script, the XP model, the
  click-to-author submission flow, and the JSON API. See
  [`docs/creep-routes.md`](docs/creep-routes.md).
- **SEO:** `src/lib/site.ts` is the canonical origin; `robots.ts`,
  `sitemap.ts`, per-page canonicals, OpenGraph/Twitter images and JSON-LD
  (`Organization`, `WebSite`, `Article`, `HowTo`, `BreadcrumbList`) live in
  `src/app` and `src/lib/seo.ts`.
- **Feature flags:** `src/lib/flags.ts`. `OVERLAY_BETA_LIVE` gates every
  overlay surface on the site until the app has been tested.

### Environment

| Variable | Purpose |
| --- | --- |
| `GNL_API_BASE_URL` | FastAPI base URL. Empty means fixtures. |
| `GNL_LIVE_REVALIDATE` | Optional, seconds. League results, rosters and standings are cached for a day; during a tournament set this (for example `300`) and redeploy, then remove it when the tournament ends. |
| `NEXT_PUBLIC_SANITY_PROJECT_ID`, `NEXT_PUBLIC_SANITY_DATASET` | Sanity read access. Defaults are baked in so the Studio always loads. |
| `SANITY_API_WRITE_TOKEN` | Editor-scoped token, server-only; lets the submit form create drafts (build orders and creep routes both reuse this one token — no separate creep-routes credential). |
| `SANITY_REVALIDATE_SECRET` | Shared secret for the Sanity webhook that hits `/api/revalidate`. |
| `NEXT_PUBLIC_SITE_URL` | Override for the canonical origin (staging). Otherwise the origin is the project's production host on Vercel (`VERCEL_PROJECT_PRODUCTION_URL`, the custom domain once one is attached), falling back to `https://warcraft-gym.com`. Share cards and canonicals use it, so it must be a host that answers. |
| `NEXT_PUBLIC_ART_ORIGIN` | Production only. The host of the Cloudflare copy of `public/` (`https://wc3-gym-art.wc3gym.workers.dev`): flags, race icons, game icons and the page textures load from there, where requests are free, instead of counting as Vercel CDN requests. Unset, they load from the site. Set it only once that host serves the files. |
| `NEXT_PUBLIC_GA_ID` | Overrides the GA4 measurement id, for a staging property. The Gym's own id is a publishable default in `src/lib/analytics.ts` — it is in the page source of every page, so it is not a secret. Set it to an empty string to switch Google Analytics off. |
| `NEXT_PUBLIC_GA_COOKIES` | `true` lets GA use cookies. **Leave unset.** GA runs in Consent Mode with storage denied, so it sets no cookies and needs no consent banner, which is what the privacy page says. Only turn it on together with a consent banner and a privacy-page update. |

Google Analytics lives in
`src/components/analytics/GoogleAnalytics.tsx` and only reports from the
production deployment — a Vercel preview is also a production *build*, so
`NEXT_PUBLIC_VERCEL_ENV` is what keeps branch pushes out of the property.
`src/lib/analytics.test.mjs` guards the parts that fail silently, chiefly
that the consent defaults are pushed before `config`.

### Analytics

Page views go to Google Analytics, behind the consent banner. Vercel Analytics
and Speed Insights were removed in October 2026: their event volume alone was
over Vercel's free-plan limits (50,000 analytics events and 10,000 Speed
Insights events a month). The `/privacy` page describes the tracking in plain
words; update it if you add any.

## Project structure

```text
src/
├── app/
│   ├── (site)/            # public routes: learn, blog, gnl, about, tools
│   ├── api/               # builds/creep-routes/creep-maps JSON APIs, revalidate webhook
│   ├── studio/            # embedded Sanity Studio
│   ├── layout.tsx         # fonts, metadata defaults, sitewide JSON-LD
│   ├── robots.ts · sitemap.ts · manifest.ts · opengraph-image.jpg
│   └── globals.css        # design tokens, key-art and panel utilities
├── components/
│   ├── ui/                # Button, PageHeader, KeyArt, Container, badges
│   ├── layout/            # header, nav, footer, wordmark
│   ├── home/              # homepage sections
│   ├── learn/ builds/ blog/ league/ creep-routes/   # per-area components
│   ├── sanity/            # Portable Text renderer
│   └── seo/               # JsonLd
├── lib/
│   ├── api/               # FastAPI client, mappers, fixtures, gnl.ts (seam)
│   ├── learn/ builds/ content/        # data access with fixture fallbacks
│   ├── creep-routes/      # map catalogue types, XP/route derivation,
│   │                       # fixtures, submission schema, JSON API serializers
│   ├── site.ts · seo.ts · flags.ts · links.ts · tools.ts · overlay.ts
│   └── discord.ts         # live member counts from the invite API
└── sanity/                # schema types, desk structure, env, image builder
scripts/
├── creep-maps/            # .w3x/.w3m → map catalogue + minimap PNG (build.mjs),
│                           # creep table (creep-table.mjs), Sanity publish (publish.mjs)
└── ...                    # WordPress migrations and build-order transcription
public/
├── maps/                  # generated creep-map minimap PNGs (see scripts/creep-maps/)
├── map-icons/             # gold-mine + neutral-building icons, via Liquipedia (see docs/creep-routes.md)
├── wc3-icons/             # creep/item button icons, via Liquipedia (creeps/, items/ — see docs/creep-routes.md)
└── ...                    # key art, faction crests, classic WC3 icons, logos, country flags (flag-icons, MIT)
```

## Deploy

Push to the Vercel project (Next.js is auto-detected) and set the env vars
above. Preview deployments work on fixtures with no secrets configured. In
Vercel, set `warcraft-gym.com` as the production domain with `www` redirecting
to the apex, and add the Sanity webhook described in
[`docs/build-orders.md`](docs/build-orders.md) so edits appear instantly.

The `Deploy art to Cloudflare` workflow uploads `public/` to the `wc3-gym-art`
Worker (`cloudflare/art/`) on every push to `main` that touches it, with the
`CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` repository secrets;
`pnpm art:deploy` does the same by hand. The token is a Cloudflare account API
token made for this workflow alone, with the Workers Scripts edit permission and
nothing else. A file the Worker does not have yet redirects to the site's own
copy, so the two deploys may land in either order.

---

Community project. Not affiliated with Blizzard Entertainment.
