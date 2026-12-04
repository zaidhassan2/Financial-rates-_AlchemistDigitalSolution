-- NarkhNama rates database schema (Supabase / PostgreSQL)
-- All access is server-side via the service role key. RLS is enabled with
-- no public policies, so only service-role keys can read or write.

create table if not exists latest_rates (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('gold','silver','currency','fuel','crypto','psx')),
  market_scope text not null check (market_scope in ('international','pakistan_interbank','pakistan_open','sarafa')),
  symbol text not null,
  name text not null,
  purity_karat int,
  unit text not null,
  buy_price numeric,
  sell_price numeric,
  price_usd numeric,
  price_pkr numeric,
  change_value numeric,
  change_percent numeric,
  source_name text not null,
  is_estimated boolean not null default false,
  effective_date date,
  updated_at timestamptz not null default now(),
  unique (symbol, market_scope)
);

create table if not exists rate_history (
  id bigint generated always as identity primary key,
  rate_id uuid not null references latest_rates(id) on delete cascade,
  price_usd numeric,
  price_pkr numeric,
  recorded_at timestamptz not null default now()
);
create index if not exists rate_history_rate_recorded_idx
  on rate_history (rate_id, recorded_at desc);

create table if not exists scraper_logs (
  id bigint generated always as identity primary key,
  job_name text not null check (job_name in (
    'gold_international','gold_sarafa','silver','currency','fuel','crypto','psx'
  )),
  status text not null check (status in ('success','fallback_used','failed')),
  records_updated int not null default 0,
  error_message text,
  execution_ms int,
  active_source text,
  source_role text check (source_role in ('primary','fallback')),
  ran_at timestamptz not null default now()
);
create index if not exists scraper_logs_job_ran_idx
  on scraper_logs (job_name, ran_at desc);

alter table latest_rates enable row level security;
alter table rate_history enable row level security;
alter table scraper_logs enable row level security;

-- Notes on columns added beyond the base spec:
--   latest_rates.effective_date  -> shown for static values (e.g. fuel schedule)
--   scraper_logs.active_source   -> feeds FeedHealth.activeSource
--   scraper_logs.source_role     -> feeds FeedHealth.sourceRole ('primary'|'fallback')
--
-- Contract mapping (computed at read time in the API layer):
--   status = 'static'   when the row came from config (is_estimated=false and
--                       effective_date set / job=fuel static path)
--   status = 'stale'    when updated_at is older than the job interval
--                       (45 min fast jobs, 36 h daily jobs)
--   status = 'estimated' when is_estimated = true (formula-derived values)
--   status = 'live'     otherwise
