# ArinEdge Stock Backend Overview

Last verified: 2026-07-01  
Backend root: `/Users/madhusha/companies/arinedge/dev/portal/backend`

## Frontend-to-Backend Flow

The Angular stock route is:

```text
/stocks/:symbol?tab=<tab>
```

Routed component:

```text
src/app/pages/stocks/stocks-page.component.*
```

The component first requests:

```http
GET /api/v1/stocks/{symbol}/workspace
```

It then requests the active non-chart tab:

```http
GET /api/v1/stocks/{symbol}/tabs/{tab}
```

Chart data uses:

```http
GET /api/v1/stocks/{symbol}/chart
```

The frontend API base is `environment.apiUrl`.

## Primary Backend Files

- Router: `app/api/v1/stocks.py`
- Workspace/query service: `app/services/stock_workspace_service.py`
- Older/general stock service: `app/services/stock_service.py`
- Database session: `app/database.py`
- Redis helpers: `app/utils/redis_cache.py`

`StockWorkspaceService` is the source of truth for the Angular stock workspace. Avoid introducing a separate hero endpoint unless response size or refresh policy materially requires it.

## Workspace Endpoint

Route:

```http
GET /api/v1/stocks/{symbol}/workspace
```

Cache:

```text
stocks:v3:{SYMBOL}:workspace
TTL: 300 seconds
```

Increment the cache version whenever the response contract changes incompatibly or new fields must bypass existing cached payloads.

Current response outline:

```json
{
  "identity": {},
  "latest_price": {},
  "snapshot": {
    "price": {},
    "valuation": {},
    "fundamentals": {},
    "range_52w": {},
    "risk": {},
    "liquidity": {},
    "intelligence": {},
    "technical": {},
    "fno": {},
    "activity": {},
    "events": {},
    "as_of": {}
  },
  "tabs": []
}
```

### `snapshot.price`

- `close`
- `change`
- `change_pct`
- `date`

### `snapshot.valuation`

- `market_cap`
- `trailing_pe`
- `forward_pe`
- `price_to_book`
- `nse_pe`
- `nse_adjusted_pe`

### `snapshot.fundamentals`

- `roe`
- `profit_margin`
- `revenue_growth`

Ratio fields sourced from `stock_info` are decimal fractions where applicable. The Angular component multiplies ROE/margins/growth by 100 for display.

### `snapshot.range_52w`

- `high`
- `low`
- `position_pct`

Position is clamped between 0 and 100.

### `snapshot.risk`

- `volatility_1y`
- `volatility_band`
- `return_observations`

Volatility is annualized standard deviation of daily returns. Current neutral display bands:

- Below 20: `Lower`
- 20 to below 35: `Moderate`
- 35 or above: `Higher`

These are context bands, not recommendations.

### `snapshot.liquidity`

- `volume`
- `average_volume_20`
- `volume_ratio`
- `volume_observations`

The 20-day average excludes the current/latest row.

### `snapshot.technical`

- `rsi_14`
- `sma_20`
- `sma_50`
- `price_vs_sma_50_pct`
- `return_1m`
- `return_6m`
- `return_1y`

RSI uses Wilder smoothing across up to 100 chronological stored closes. Returns use the latest stored close and the nearest stored close on or before the target date.

### `snapshot.fno`

- `snapshot_time`
- `expiry`
- `spot_price`
- `pcr_oi`
- `atm_iv`
- `call_wall`
- `put_wall`
- `total_oi`
- `change_in_oi`
- `total_volume`

The query uses the latest inserted snapshot and nearest non-expired expiry. Return `null` for non-F&O symbols or absent snapshots.

### `snapshot.activity`

- `block_deals_90d`
- `bulk_deals_90d`
- `latest_block_deal`
- `latest_bulk_deal`
- `latest_short_selling`

Counts are factual row counts. Latest objects carry their own dates and must not be described as current without showing freshness.

### `snapshot.events`

- `next_earnings`
- `latest_earnings`
- `latest_corporate_action`

Upcoming earnings dates originate from stored estimates. Corporate-action dates are currently strings.

### `snapshot.intelligence`

Latest `nexus_signal_instances` row with signal metadata and source timestamp. It is research context, not a stock-wide risk score.

### `snapshot.as_of`

Separate timestamps for price, profile, range, P/E context, Nexus, F&O and activity. Do not replace them with one misleading global timestamp.

## Workspace Tabs

Allowed tab IDs:

- `overview`
- `financials`
- `ownership`
- `news-events`
- `fno`
- `deals`
- `peers`
- `nexus-risk`

Availability is computed from actual table existence for the symbol. Unavailable tabs include a reason.

Tab cache policy in `app/api/v1/stocks.py`:

- F&O and Nexus/Risk: 60 seconds
- Overview and News/Events: 300 seconds
- Other tabs: 21,600 seconds

## Other Stock Routes

```http
GET /api/v1/stocks/search
GET /api/v1/stocks/dashboard
GET /api/v1/stocks/{symbol}/chart
GET /api/v1/stocks/{symbol}/financials
GET /api/v1/stocks/last-updated
```

The route declaration order matters because dynamic `/{symbol}` routes can capture static paths if placed incorrectly.

## Frontend Hero Contract

The compact hero is inside:

```html
<div class="ae-stock-hero mb-3">
```

Current visual structure:

1. Compact identity/price and market-lens band
2. Valuation and quality ribbon
3. Technical, F&O, events and activity tape

Design constraints established by the user:

- Modify only the hero when the request is hero-scoped.
- Keep the current compact design unless explicitly asked to redesign.
- Avoid gradients.
- Minimize whitespace.
- Use existing page-local theme variables.
- Show more information through dense ribbons/tapes, not larger cards.
- Maintain explicit `—`, zero-count and missing states.

## Performance Notes

- Keep the workspace response cached for five minutes.
- Avoid `upper(underlying_symbol)` for `option_chain_snapshots`; exact symbol comparison can use the existing index.
- Selecting `max(snapshot_time)` repeatedly caused slow scans. The current snapshot lookup starts from the latest descending `id`, then aggregates the matching symbol/snapshot/expiry.
- Use `lower(symbol)=lower(:symbol)` for block/bulk tables because matching functional indexes exist.
- The direct SBIN service validation, including process startup and remote connection, was approximately 6.3 seconds after the option-query correction. Cached API responses should be substantially faster.
- Do not add unbounded financial, news, option-chain or Nexus arrays to the workspace response.

## Validation Commands

Backend syntax:

```bash
cd /Users/madhusha/companies/arinedge/dev/portal/backend
PYTHONPYCACHEPREFIX=/tmp/arinedge-pycache \
  python3 -m py_compile app/services/stock_workspace_service.py app/api/v1/stocks.py
git diff --check -- app/services/stock_workspace_service.py app/api/v1/stocks.py
```

Real read-only SBIN contract:

```bash
set -a
source .env
set +a
TESTING=true NEXUS_ENABLE_SCHEDULER=false ./.venv/bin/python -c \
  "from app.database import SessionLocal; from app.services.stock_workspace_service import StockWorkspaceService; import json; db=SessionLocal(); data=StockWorkspaceService(db).workspace('SBIN'); print(json.dumps(data['snapshot'], default=str, indent=2)); db.close()"
```

Frontend:

```bash
cd /Users/madhusha/companies/arinedge/dev/portal/arinedge_web
npm run build -- --verbose
git diff --check
```

## Data-Safety Rules

- Use source tables and stored/derived formulas only.
- Never synthesize unavailable production data.
- Never convert Nexus signals into buy/sell calls.
- Do not promote stale ownership or incomplete insider rows.
- Do not use current index-membership mappings until their semantic errors are fixed.
- Preserve nullability across the API and render missing values honestly.
