# F&O Option Chain — Design Spec

## Overview

Build a full-stack Futures & Options option chain page replacing the `/expiry-chain` placeholder. The page shows a real-time option chain with live pricing, Greeks, OI visualization, and market analytics — powered by enriched backend data from the Upstox WebSocket v3 protobuf feed.

## Architecture

```
Upstox MarketFullFeed (WS v3) → Backend (upstox_ws.py parses option ticks) →
  market_data table (PostgreSQL) → /api/v1/fno/option-chain (enriched response) →
    Angular ExpiryChain component (polling every 3s)
```

## Backend Changes

### 1. Market Data Model Extension (`backend/app/models/market_data.py`)

Add nullable columns to `MarketData`:
- `bid` (Float)
- `ask` (Float)
- `oi` (Float) — Open Interest
- `oi_change` (Float) — Change in OI
- `iv` (Float) — Implied Volatility
- `delta` (Float)
- `gamma` (Float)
- `theta` (Float)
- `vega` (Float)
- `rho` (Float)
- `volume` (BigInteger)

### 2. Upstox WS Handler Extension (`backend/app/services/upstox_ws.py`)

Currently parses only `indexFF` (IndexFullFeed). Add `marketFF` (MarketFullFeed) parsing:

```python
if feed_obj.HasField('marketFF'):
    mff = feed_obj.marketFF
    # Extract: LTPC (ltp, change, change_percent)
    # MarketLevel → Quote (bid_price, bid_qty, ask_price, ask_qty)
    # OptionGreeks (delta, gamma, theta, vega, rho)
    # oi, iv, volume
    # Store in market_data table via MarketDataService
```

### 3. Dynamic WS Subscription (`backend/app/services/upstox_ws.py`)

Add ability to subscribe/unsubscribe instrument keys at runtime:
- New method: `subscribe_instrument_keys(keys: list[str])` — sends sub message to Upstox WS
- New method: `unsubscribe_instrument_keys(keys: list[str])` — sends unsub message
- Track active subscriptions in a set

### 4. New API Endpoint (`backend/app/api/v1/fno.py`)

```
POST /api/v1/fno/subscribe
Body: { "underlying_symbol": "NIFTY", "expiry": 1779820199000 }
Response: { "subscribed": 288, "instrument_keys": [...] }
```

Calls `FnoService` to get instrument keys for symbol+expiry, then calls `UpstoxWSClient.subscribe_instrument_keys()`.

### 5. Enriched Option Chain (`backend/app/api/v1/fno.py`)

Extend `OptionChainItem` schema with:
```python
class OptionChainItem(BaseModel):
    # Existing static fields
    instrument_key: str
    trading_symbol: str
    instrument_type: str
    strike_price: float | None
    lot_size: int
    tick_size: float
    asset_type: str
    underlying_symbol: str
    name: str
    exchange: str
    # New live pricing fields
    last_price: float | None = None
    bid: float | None = None
    ask: float | None = None
    volume: int | None = None
    oi: float | None = None
    oi_change: float | None = None
    iv: float | None = None
    delta: float | None = None
    gamma: float | None = None
    theta: float | None = None
    vega: float | None = None
    rho: float | None = None
    change: float | None = None
    change_percent: float | None = None
```

In `get_option_chain()`, after fetching instruments, query `market_data` for the latest row per `instrument_key` and merge into response.

### 6. New API: Option Quotes (fallback/initial load)

```
GET /api/v1/fno/option-quotes?underlying_symbol=NIFTY&expiry=1779820199000
```

Returns only the live fields for all instruments in the chain (smaller payload than full chain). Used for initial load minification.

Alternatively, this data can be folded into the enriched `/fno/option-chain` response directly.

## Frontend Changes

### 1. F&O Service (`src/app/shared/services/fno.service.ts`)

Provides:
- `getSymbols(search?: string)`: Observable of FnoSymbol[]
- `getExpiries(symbol: string)`: Observable of FnoExpiry[]
- `getOptionChain(symbol: string, expiry: number)`: Observable of enriched OptionChainItem[]
- `subscribeChain(symbol: string, expiry: number)`: POST to trigger backend WS subscription
- Polling helper using `interval(3000)` + `switchMap`

### 2. Types (`src/app/shared/models/fno.types.ts`)

```typescript
export interface FnoSymbol { id: string; symbol: string; name: string; segment: string; exchange: string; assetType: string; lotSize: number; tickSize: number; weekly: boolean; }

export interface FnoExpiry { id: string; expiryDate: string; expiryTimestamp: number; weekly: boolean; daysToExpiry: number; }

export interface OptionContract {
  instrumentKey: string; tradingSymbol: string; instrumentType: 'CE' | 'PE';
  strikePrice: number; lotSize: number; tickSize: number;
  lastPrice: number | null; bid: number | null; ask: number | null;
  volume: number | null; oi: number | null; oiChange: number | null;
  iv: number | null; delta: number | null; gamma: number | null;
  theta: number | null; vega: number | null; rho: number | null;
  change: number | null; changePercent: number | null;
}

export interface OptionChainRow {
  strike: number; call?: OptionContract; put?: OptionContract;
  isATM: boolean; maxOi: number;
}

export interface ChainAnalytics {
  pcr: number; maxPain: number; atmIv: number;
  ivPercentile: number; totalOi: number; totalVolume: number;
}
```

### 3. ExpiryChain Component (`src/app/pages/expiry/chain/`)

Replace placeholder with full implementation.

**Component state (Angular Signals):**
- `symbols`: WritableSignal<FnoSymbol[]>
- `selectedSymbol`: WritableSignal<FnoSymbol | null>
- `expiries`: WritableSignal<FnoExpiry[]>
- `selectedExpiry`: WritableSignal<FnoExpiry | null>
- `optionChain`: WritableSignal<OptionChainRow[]>
- `analytics`: ComputedSignal<ChainAnalytics>
- `showGreeks`: WritableSignal<boolean>
- `viewMode`: WritableSignal<'calls' | 'puts' | 'both'>
- `loading`: WritableSignal<boolean>
- `lastUpdated`: WritableSignal<Date | null>

**Component template structure:**
```html
<div class="container-fluid px-3 px-md-4 py-3">
  <!-- Header: Symbol selector + underlying price -->
  <div class="page-header">...SymbolSelector + UnderlyingHeader...</div>

  <!-- Controls: Expiry pills + view toggles -->
  <div class="controls-bar">...ExpiryPills + ViewControls...</div>

  <!-- Main card containing the option chain table -->
  <div class="card-coinbase elevated">
    <div class="table-responsive">
      <table class="table option-chain-table">
        <!-- Dynamic headers based on viewMode + showGreeks -->
        <!-- Body rows from optionChain signal -->
      </table>
    </div>
    <!-- Footer analytics bar -->
    <div class="analytics-bar">...PCR | Max Pain | ATM IV | IV% | Total OI | Total Vol...</div>
  </div>

  <!-- Loading overlay -->
  @if (loading()) { <div class="loading-overlay">...</div> }
</div>
```

### 4. Key UI Behaviors

**Symbol selection:**
- On init, fetch all symbols
- Show as searchable dropdown with typeahead
- First symbol in list auto-selected
- On select → fetch expiries → select nearest future expiry → fetch chain → subscribe

**Expiry selection:**
- Horizontal scrollable pills
- Each pill shows expiry date + DTE (e.g., "04 Jun (8d)")
- Nearest expiry pre-selected
- Monthly expiries separated visually from weekly

**Strike price row:**
- ATM strike determined by comparing strike to underlying LTP
- ATM row gets class `.row-atm`: subtle orange left border, `$secondary` text on strike
- Row hover effect: light gray background
- OI bars: CSS-only `::after` pseudo-element, width = (oi / maxOiInChain) * 100%, green for CE, red for PE

**Greeks toggle:**
- Button "Greeks" toggles `showGreeks()` signal
- When on, insert Delta, Gamma, Theta, Vega columns between Volume and Strike (for both CE and PE sides)
- Columns collapse/expand with CSS transition

**View mode:**
- Buttons: Calls | Puts | Both
- `both` = default, show both CE and PE columns
- `calls` = hide PE columns, only show CE
- `puts` = hide CE columns, only show PE
- Implemented via CSS class + `*ngIf` or `@if` blocks

**Polling:**
- On init + symbol/expiry change: start `interval(3000)` pipe
- Use `switchMap` to cancel previous when symbol/expiry changes
- Subscribe while component is alive
- Stop polling when tab hidden (use `document.visibilitychange`)

**Hover action:**
- Each price cell (LTP, Bid, Ask) has hover state
- On hover: show floating pill buttons "[Buy] [Sell]"
- Placeholder for now — actual order placement TBD

### 5. Component Tree

```
ExpiryChain
├── SymbolSelectorComponent (inline or shared)
│   └── input with typeahead dropdown
├── UnderlyingPriceCard (inline)
│   └── symbol name + last price + change% + badge
├── ExpiryPillsComponent (inline)
│   └── horizontal scrollable pill list
├── ViewControlsComponent (inline)
│   ├── Calls/Puts/Both toggle buttons
│   ├── Greeks toggle button
│   └── Strike range selector (future)
└── OptionChainTableComponent (inline)
    ├── Table header
    ├── Table body rows
    │   └── call fields | strike | put fields
    ├── OI bar visual (CSS-only)
    └── Footer analytics bar
        ├── PCR stat
        ├── Max Pain stat
        ├── ATM IV stat
        ├── IV Percentile stat
        ├── Total OI stat
        └── Total Volume stat
```

## File Changes Summary

### Backend
| File | Change |
|------|--------|
| `backend/app/models/market_data.py` | Add bid, ask, oi, oi_change, iv, delta, gamma, theta, vega, rho, volume (BigInteger) columns |
| `backend/app/schemas/fno.py` | Extend `OptionChainItem` with live pricing fields |
| `backend/app/services/upstox_ws.py` | Add `MarketFullFeed` parsing, dynamic subscribe/unsubscribe |
| `backend/app/services/market_data_service.py` | Add `store_option_tick()` method |
| `backend/app/api/v1/fno.py` | Enrich `/fno/option-chain` response, add `POST /fno/subscribe` |
| `backend/alembic/versions/` | New migration for market_data table changes |

### Frontend
| File | Change |
|------|--------|
| `src/app/shared/services/fno.service.ts` | **New file** — F&O API service with polling |
| `src/app/shared/models/fno.types.ts` | **New file** — F&O TypeScript interfaces |
| `src/app/pages/expiry/chain/expiry-chain.ts` | Rewrite — full component with signals + polling |
| `src/app/pages/expiry/chain/expiry-chain.html` | Rewrite — full option chain template |
| `src/app/pages/expiry/chain/expiry-chain.scss` | Rewrite — full styling |

## Design Principles

- **Coinbase-inspired** design language: white canvas, hairline borders, `$radius-xl` cards
- **Data density**: compact table with 36px rows, monospace numbers via JetBrains Mono
- **Color semantics**: `$secondary` (orange) for ATM highlight, `$success` (green) for positive/Call OI, `$danger` (red) for negative/Put OI
- **Progressive enhancement**: Greeks hidden by default, OI bars as visual affordance
- **Responsive**: horizontal scroll on small screens, column reduction on mobile

## Out of Scope (Phase 2)

- Actual order placement (buy/sell) — placeholder hover actions only
- IV Surface 3D visualization (`/expiry-surface`)
- Gamma Exposure / GEX (`/expiry-gamma`)
- Expiry Calendar (`/expiry-calendar`)
- Strategy builder / Basket mode
- Payoff chart integration
- Dark mode
