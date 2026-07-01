# ArinEdge Stock Database Overview

Last verified: 2026-07-01  
Backend database: PostgreSQL configured by `/Users/madhusha/companies/arinedge/dev/portal/backend/.env`

## Purpose

This document is the starting map for stock workspace work. It records the real tables used by `/stocks/:symbol`, the current SBIN coverage, important columns, freshness differences, and known data-quality traps.

Always verify the live schema before migrations or when collectors change.

## Primary Stock Tables

### `stock_info`

One or more fetched company-profile rows per ticker.

Important columns:

- Identity: `symbol`, `ticker`, `company_name`, `sector`, `industry`, `description`
- Valuation: `market_cap`, `trailing_pe`, `forward_pe`, `price_to_book`, `dividend_yield`
- Quality/growth: `roe`, `roa`, `profit_margins`, `revenue_growth`, `earnings_growth`
- Earnings: `eps`, `forward_eps`
- Freshness: `fetched_at`

SBIN verified values on 2026-07-01 included trailing P/E 11.13756, forward P/E 9.936781, P/B 1.5830398, ROE 0.15477 and market cap 9,371,846,180,864.

### `stock_prices`

Daily OHLCV keyed by `ticker` and `date`.

Important columns: `open`, `high`, `low`, `close`, `volume`, `dividends`, `stock_splits`.

Uses:

- Latest close and daily movement
- 20-day average volume and relative volume
- Annualized one-year volatility
- RSI(14)
- SMA-20/SMA-50 and price distance from SMA-50
- One-month, six-month and one-year returns

SBIN has 7,652 rows. The latest verified stored close was ₹1,036.10 on 2026-06-29.

### `stock_daily_metrics`

Precomputed technical/intelligence table with RSI, moving averages, realized volatility, option metrics, regimes, news and factor scores.

Important caveat: SBIN had no row when checked on 2026-07-01. The workspace therefore derives RSI, moving averages and returns from `stock_prices`. Do not assume this table is populated.

## NSE Reference Tables

### `nse_pe_ratios`

Columns: `report_date`, `symbol`, `pe`, `adjusted_pe`.

SBIN had 121 rows; latest verified date was 2026-06-30.

### `nse_52_week_high_low`

Columns: `report_date`, `symbol`, `adj_52_week_high`, `adj_52_week_low`.

Used to calculate the current price's percentage position within the 52-week range.

### `nse_top_gainers_losers`

Columns include `report_date`, `symbol`, `category`, `ltp`, `change_pct`.

Useful for dated market-ranking context, not as the primary live price.

### `nse_corporate_actions`

Important columns: `ex_date`, `symbol`, `purpose`, `isin`, `face_value`.

`ex_date` is currently stored as text in values such as `15-May-2026`; do not perform date arithmetic without normalization.

SBIN's verified row described a dividend of ₹17.35 per share.

### `nse_block_deals` and `nse_bulk_deals`

Important columns:

- `trade_date`, `symbol`, `security_name`
- `client_name`, `buy_sell`
- `quantity_traded`, `trade_price`, `remarks`

Use dated counts and the latest actual row. A zero count means no matching row in the selected window, not “neutral activity.”

SBIN had no block or bulk rows when checked on 2026-07-01.

### `nse_short_selling`

Columns: `trade_date`, `symbol`, `security_name`, `quantity`.

SBIN's latest verified row was 981 shares on 2026-06-24.

### `nse_indice_stocks` and `market_indices`

These tables map symbols to index IDs and names.

Known data-quality problem: SBIN is mapped to unrelated indices such as NIFTY AUTO, NIFTY MEDIA and small-cap indices. Do not show index memberships until the mapping pipeline is corrected and validated.

## F&O Tables

### `option_chain_snapshots`

Primary current option-chain source.

Identity/freshness:

- `trade_date`, `snapshot_time`
- `underlying_symbol`, `underlying_type`
- `expiry`, `strike_price`, `option_type`, `instrument_key`

Market data:

- `underlying_spot_price`, `pcr`
- `ltp`, `volume`, `oi`, `prev_oi`, `change_in_oi`
- `bid_price`, `bid_qty`, `ask_price`, `ask_qty`
- `iv`, `delta`, `gamma`, `theta`, `vega`, `pop`

Useful snapshot derivations:

- Nearest non-expired expiry
- OI PCR: total put OI divided by total call OI
- ATM IV: average CE/PE IV at the nearest strike
- Call wall: CE strike with maximum OI
- Put wall: PE strike with maximum OI
- Total OI, OI change and option volume

SBIN had 114,038 rows. Verified 2026-07-01 snapshot:

- Snapshot: 2026-07-01 08:26:30 UTC
- Expiry: 2026-07-28
- Spot: ₹1,041.40
- OI PCR: 0.98136
- ATM IV: 20.87%
- Call wall: 1,100
- Put wall: 1,050
- Total OI: 42,654,750
- OI change: 3,747,750

Performance note: use exact `underlying_symbol = :symbol` so the existing index can be used. The workspace selects the latest inserted snapshot through descending `id`; using `upper(underlying_symbol)` and repeated maximum scans was materially slower.

Related tables with SBIN data include `fno_instruments`, `fno_symbols`, `option_contracts` and `nexus_option_snapshots`. They are not currently required by the compact workspace snapshot.

## Earnings, Ownership and Financials

### `stock_earnings_dates`

Columns: `report_date`, `eps_estimate`, `eps_actual`, `surprise_pct`, `revenue_estimate`, `revenue_actual`.

SBIN verified:

- Next stored earnings date: 2026-08-06
- EPS estimate: 18.32
- Latest actual report: 2026-05-08
- EPS surprise: +7.41%

Future dates are estimates and should be presented as scheduled/stored dates, not guaranteed event dates.

### `stock_financials`

Long-form financial statements keyed by `ticker`, `statement_type`, `fiscal_date`, `line_item`, `value`.

SBIN has substantial coverage. Use the Financials tab for full statements; keep only high-value ratios in the hero.

### `stock_holders`

Columns include holder type/name, shares, report date and percent held.

Known SBIN issue: sampled holder reports were from 2022 and some `percent_held` values were null. Do not promote these rows into the hero without freshness checks.

### `stock_insider_transactions`

Columns include transaction date, insider name/type, shares and price.

Known SBIN issue: sampled rows had null transaction dates, blank transaction types and null prices. Do not summarize these as insider buying/selling.

## Nexus Tables

### `nexus_signal_instances`

Important columns:

- `signal_code`, `signal_family`, `severity`
- `confidence`, `anomaly_score`
- `event_time`, `title`, `summary`
- `explanation`, `features`, `regime_context`, `data_quality`
- `no_trade_recommendation`

Use the latest signal as dated research context. Never present it as an overall stock rating or trade recommendation.

### Other populated SBIN Nexus tables

- `nexus_events`
- `nexus_predictions`
- `nexus_signal_labels`
- `nexus_anomaly_scores`
- `nexus_signal_episodes`
- `nexus_signal_feature_snapshots`
- `nexus_option_snapshots`

These contain deeper signal evaluation, anomaly and options context. They are suitable for the Nexus & Risk tab. Avoid duplicating stale predictions in the hero when fresher option-chain data exists.

## Current Hero Data Policy

The compact stock hero may show:

- Identity, price and independent freshness dates
- Valuation and fundamental ratios
- 52-week position, volatility and relative volume
- RSI, SMA distance and historical returns
- Nearest-expiry F&O metrics
- Upcoming earnings and latest EPS surprise
- Latest corporate action
- Block/bulk counts and short-selling quantity
- Latest dated Nexus signal

Do not show:

- Invented composite risk/value scores
- Buy/sell calls
- Broken index membership mappings
- Stale holder data without a visible report date
- Insider summaries derived from incomplete rows
- Zero or missing values disguised as positive/neutral signals

## Read-Only Verification Pattern

From the backend directory:

```bash
set -a
source .env
set +a
TESTING=true NEXUS_ENABLE_SCHEDULER=false ./.venv/bin/python -c \
  "from app.database import SessionLocal; from app.services.stock_workspace_service import StockWorkspaceService; import json; db=SessionLocal(); data=StockWorkspaceService(db).workspace('SBIN'); print(json.dumps(data['snapshot'], default=str, indent=2)); db.close()"
```

This connects to the configured database and must remain read-only.
