-- Shared public whale signals and wallet profiles. No user ownership:
-- rows are derived from Pascal's public market data.

create table if not exists signals (
  id text primary key,
  wallet text not null,
  symbol text not null,
  side text not null,
  contracts double precision not null,
  notional_usd double precision not null,
  avg_price double precision not null,
  fill_count integer not null,
  window_ms bigint not null,
  first_ts_ms bigint not null,
  last_ts_ms bigint not null,
  taker_contracts double precision not null default 0,
  maker_contracts double precision not null default 0,
  holding_size double precision,
  holding_entry double precision,
  username text,
  mm_score double precision not null default 0,
  mm_reasons text not null default '',
  suppressed boolean not null default false,
  updated_at timestamptz not null default now()
);

create index if not exists signals_last_ts_idx on signals (last_ts_ms);
create index if not exists signals_wallet_idx on signals (wallet);

create table if not exists wallet_profiles (
  wallet text primary key,
  username text,
  collateral_usd double precision,
  maker_notional double precision not null default 0,
  taker_notional double precision not null default 0,
  maker_ratio double precision not null default 0,
  position_count integer not null default 0,
  mm_score double precision not null default 0,
  mm_reasons text not null default '',
  updated_at timestamptz not null default now()
);
