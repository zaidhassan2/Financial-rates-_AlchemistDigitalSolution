# NarkhNama — Live Financial Rates Hub

A Pakistan and international market-rates portal: gold, silver, currency,
fuel, crypto and PSX data with live charts, an embeddable ticker widget,
and a self-hosted data engine.

- **Live site:** _add your Vercel URL here_
- **Repo:** `Live-Financial-Rates-Hub_AlchemistDigitalSolution`

## Features

- Dashboard overview: ticker, key rates, gold/silver comparison, trends, calculators
- Dedicated pages: `/gold-silver`, `/currency`, `/fuel`, `/crypto`, `/psx`
- Embeddable ticker: `/widget/ticker?theme=dark|light` (iframe, `frame-ancestors *` on that route only)
- `/embed` page with copy-paste iframe snippet
- Status drawer showing every feed's last sync, status and active source
- Light/dark themes, responsive from 375px, keyboard accessible
- Data states: live, estimated, static, stale, loading, empty, error

## Architecture

```mermaid
flowchart LR
  subgraph Sources["Data sources"]
    GA[gold-api.com]
    SQ[Swissquote feed]
    FP[forex.pk]
    FX[forex.com.pk]
    ER[open.er-api.com]
    CG[CoinGecko]
    KR[Kraken]
    PSX[dps.psx.com.pk]
    CFG[config/fuel-fallback.json]
  end

  subgraph Engine["Ingest engine (src/lib/ingest)"]
    AD[Adapters] --> VAL[Validation] --> RUN[run-job: primary → fallback → last good]
  end

  subgraph DB["Supabase (PostgreSQL)"]
    LR[latest_rates]
    RH[rate_history]
    SL[scraper_logs]
  end

  Sources --> AD
  RUN --> LR
  RUN --> RH
  RUN --> SL

  subgraph API["Next.js API routes"]
    R1["/api/rates/*"]
    R2["/api/ticker"]
    R3["/api/health/scrapers"]
    R4["/api/cron/sync"]
  end

  DB --> API
  API --> FE[Next.js frontend]
  CRON[Vercel Cron / external scheduler / GitHub Actions] --> R4
```

### ETL fallback flow

```mermaid
flowchart TD
  A[Cron triggers /api/cron/sync?group=fast|daily] --> B[For each job independently]
  B --> C{Primary adapter}
  C -->|fetch + validate OK| D[Upsert latest_rates + append history + log 'success']
  C -->|fetch fails or all rates invalid| E{Secondary adapter}
  E -->|OK| F[Upsert + log 'fallback_used']
  E -->|fails| G[Keep last good values untouched + log 'failed']
  G --> H[Rows age past freshness interval → shown as 'stale']
```

Validation rejects `null`/`NaN`/non-positive prices, `buy > sell`, and moves
larger than 30% vs the previous accepted value. Each run writes one
`scraper_logs` row per job.

## Tech stack

Next.js 16 (App Router, Route Handlers) · TypeScript · Tailwind CSS 4 ·
Recharts · Supabase (PostgreSQL) · cheerio · zod-ready · Vitest · Vercel

## Database schema

See [`supabase/schema.sql`](supabase/schema.sql). Three tables:

- `latest_rates` — current value per `(symbol, market_scope)`; `unique` upsert key
- `rate_history` — append-only price points per rate (powers the charts)
- `scraper_logs` — one row per job per run (`success` / `fallback_used` / `failed`)

RLS is enabled on all tables with no public policies — all access is
server-side via the service role key.

Status is computed at read time: `static` (has `effective_date`, e.g. fuel
schedule) → `stale` (older than the job's freshness interval: 45 min fast,
36 h daily) → `estimated` (`is_estimated`, formula-derived) → `live`.

## API documentation

All GET endpoints return `{ "data": ..., "meta": { "updatedAt" } }` and
errors `{ "error": { "code", "message" } }`. CORS is open (`*`) and responses
use `s-maxage=60, stale-while-revalidate=300`.

| Endpoint | Data |
|---|---|
| `GET /api/rates/all` | `Grouped` — all categories split international/pakistan |
| `GET /api/rates/[category]` | `{ international: Rate[]; pakistan: Rate[] }` |
| `GET /api/rates/history/[symbol]?days=7\|30&scope=` | `History` (scope optional; currencies default `pakistan_interbank`) |
| `GET /api/ticker` | `TickerItem[]` |
| `GET /api/health/scrapers` | `FeedHealth[]` |
| `POST\|GET /api/cron/sync?group=fast\|daily\|all` | cron only, `Authorization: Bearer $CRON_SECRET` |

Example:

```bash
curl https://your-domain.vercel.app/api/rates/currency
# → { "data": { "international": [...], "pakistan": [...] }, "meta": { "updatedAt": "..." } }
```

Type contracts live in [`src/lib/contract.ts`](src/lib/contract.ts) — field
names are shared with the frontend and must not change.

## Data sources & formulas

| Category | Primary | Fallback |
|---|---|---|
| Gold intl | gold-api.com | Swissquote public BBO feed |
| Gold PKR (Sarafa) | forex.pk bullion page | spot × USD/PKR formula (estimated) |
| Silver | gold-api.com | Swissquote public feed |
| Currency | forex.com.pk open + interbank tables | open.er-api.com (single reference rate) |
| Fuel | OGRA notified prices PDF (`/price-publications`) | `config/fuel-fallback.json` static |
| Crypto | CoinGecko | Kraken |
| PSX | dps.psx.com.pk EOD feed | last good value → stale |

Formulas: `TOLA_G = 11.664`, `TROY_OZ_G = 31.1034768`,
`usdPerGram = usdPerOz / TROY_OZ_G`, `pkr24kPerGram = usdPerGram × USD/PKR`,
`perTola(k) = pkr24kPerGram × TOLA_G × k/24`, `per10g(k) = pkr24kPerGram × 10 × k/24`.
Formula output excludes local premiums, duties and making charges and is
always labelled **estimated**. Crypto PKR uses the latest stored USD/PKR
interbank rate.

### Known limitations

- `dps.psx.com.pk` rotates nodes and sometimes serves 404/503 — the runner
  keeps the last good value and shows it as `stale`.
- OGRA publishes notified petrol/diesel prices as PDFs (scraped automatically).
  Kerosene and Light Diesel are not in that publication and remain static
  config values until a source is found.
- forex.pk publishes only 24K gold; other karats are proportional (k/24).
- Sources with no history endpoint accumulate charts from first sync;
  `scripts/backfill.ts` fills crypto + FX history where available.

## Local setup

```bash
npm install
cp .env.example .env.local   # fill in values (see below)
npm run dev                  # http://localhost:3000
```

Environment variables:

| Var | Purpose |
|---|---|
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | service role key — **server only** |
| `CRON_SECRET` | bearer secret for `/api/cron/sync` |
| `NEXT_PUBLIC_SITE_URL` | public origin (used by embed snippet) |
| `NEXT_PUBLIC_USE_FIXTURES` | `true` = sample data mode; **must be `false` in production** |

Fixture mode (`NEXT_PUBLIC_USE_FIXTURES=true`) serves data from
`src/fixtures/` and shows a visible **SAMPLE DATA** badge. It is for UI
development only.

## Deployment (Vercel)

1. Push this repo to GitHub (`Live-Financial-Rates-Hub_AlchemistDigitalSolution`).
2. Import the repo in Vercel; framework preset: Next.js.
3. Add the env vars above in **Project → Settings → Environment Variables**
   (Production + Preview). Set `NEXT_PUBLIC_USE_FIXTURES=false`.
4. `vercel.json` already schedules the **daily** group via Vercel Cron
   (`GET /api/cron/sync?group=daily`, 03:00 UTC). Vercel Cron calls with GET —
   the route accepts both GET and POST with the same secret check.
5. **Fast group (every ~15–30 min):** Hobby plan allows only daily crons, so
   use an external scheduler — e.g. cron-job.org — calling
   `POST https://<domain>/api/cron/sync?group=fast` with header
   `Authorization: Bearer $CRON_SECRET`. The GitHub Actions workflow in
   `.github/workflows/sync.yml` is a backup (needs `NEXT_PUBLIC_SITE_URL` and
   `CRON_SECRET` repo secrets).
6. Apply `supabase/schema.sql` in the Supabase SQL editor, then run
   `npx tsx scripts/backfill.ts` once to seed available history.

## Embedding the ticker

```html
<iframe src="https://your-domain.vercel.app/widget/ticker?theme=dark"
        width="100%" height="46" style="border:0" loading="lazy"
        title="Live market rates"></iframe>
```

Use `theme=light` for the light theme. `/embed` on the site generates this
snippet with a copy button.

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | dev server |
| `npm run build` | production build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | eslint |
| `npm test` | vitest suite (formulas, validation, fallback, parsers, API params) |
| `npx tsx scripts/backfill.ts` | seed 30d history where sources provide it |
