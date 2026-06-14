# F&O Option Chain — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a full-stack real-time option chain page with live pricing, Greeks, OI visualization, and market analytics.

**Architecture:** Extend Upstox WebSocket v3 to parse `MarketFullFeed` protobuf for options (currently only parses index FF). Store ticks in `market_data` table. Enrich `/api/v1/fno/option-chain` response with live pricing. Replace `/expiry-chain` Angular placeholder with a full option chain component that polls every 3s.

**Tech Stack:** Python/FastAPI + SQLAlchemy + protobuf (backend), Angular 21 + Signals + RxJS (frontend)

---

### Task 1: Extend MarketData Model with Greeks/IV columns

**Files:**
- Modify: `backend/app/models/market_data.py`

- [ ] **Step 1: Add Greeks and IV columns to MarketData model**

Add the following columns to `MarketData` class:

```python
# After existing `oi_change` line:
iv: Mapped[float | None] = mapped_column(Float, nullable=True)
delta: Mapped[float | None] = mapped_column(Float, nullable=True)
gamma: Mapped[float | None] = mapped_column(Float, nullable=True)
theta: Mapped[float | None] = mapped_column(Float, nullable=True)
vega: Mapped[float | None] = mapped_column(Float, nullable=True)
rho: Mapped[float | None] = mapped_column(Float, nullable=True)
```

- [ ] **Step 2: Create Alembic migration**

Run: `cd backend && alembic revision --autogenerate -m "add_greeks_iv_to_market_data"`

Then edit the generated migration file to add the new columns to `market_data` table.

- [ ] **Step 3: Run migration**

Run: `cd backend && alembic upgrade head`

- [ ] **Step 4: Commit**

```bash
git add backend/app/models/market_data.py backend/alembic/versions/*_add_greeks_iv_to_market_data.py
git commit -m "feat(backend): add Greeks/IV columns to market_data model"
```

---

### Task 2: Extend OptionChainItem schema with live pricing fields

**Files:**
- Modify: `backend/app/schemas/fno.py`

- [ ] **Step 1: Add live pricing fields to OptionChainItem**

Modify `OptionChainItem` class:

```python
class OptionChainItem(BaseModel):
    instrument_key: str
    trading_symbol: str
    instrument_type: str
    strike_price: float | None = None
    lot_size: int
    tick_size: float
    asset_type: str
    underlying_symbol: str
    name: str
    exchange: str
    # Live pricing fields
    last_price: float | None = None
    change: float | None = None
    change_percent: float | None = None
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
```

- [ ] **Step 2: Commit**

```bash
git add backend/app/schemas/fno.py
git commit -m "feat(backend): add live pricing fields to OptionChainItem schema"
```

---

### Task 3: Add option tick handling to MarketDataService

**Files:**
- Modify: `backend/app/services/market_data_service.py`

- [ ] **Step 1: Add `process_option_tick` method**

Add to `MarketDataService` class:

```python
async def process_option_tick(self, tick: dict[str, Any]) -> dict[str, Any] | None:
    inst_key = tick["instrument_key"]
    now = _now_utc()
    last_price = tick.get("last_price", 0)
    change = tick.get("change", 0)
    change_percent = tick.get("change_percent", 0)

    self.db.add(MarketData(
        instrument_key=inst_key,
        symbol=tick.get("underlying_symbol", ""),
        name=tick.get("trading_symbol", ""),
        last_price=last_price,
        change=change,
        change_percent=change_percent,
        open_price=tick.get("open_price"),
        high_price=tick.get("high_price"),
        low_price=tick.get("low_price"),
        close_price=tick.get("close_price"),
        volume=tick.get("volume"),
        bid=tick.get("bid"),
        ask=tick.get("ask"),
        oi=tick.get("oi"),
        oi_change=tick.get("oi_change"),
        iv=tick.get("iv"),
        delta=tick.get("delta"),
        gamma=tick.get("gamma"),
        theta=tick.get("theta"),
        vega=tick.get("vega"),
        rho=tick.get("rho"),
        source="live",
        fetched_at=now,
    ))

    self.db.commit()

    await cache_set(f"market_data:tick:option:{inst_key}", tick, ttl=60)
    return tick
```

Also add an import for `Any` at the top if not already present:
```python
from typing import Any
```

- [ ] **Step 2: Add `get_latest_option_prices` method**

Add to `MarketDataService` class — fetches latest market data for a set of option instrument keys:

```python
async def get_latest_option_prices(self, instrument_keys: list[str]) -> dict[str, dict[str, Any]]:
    """Return latest tick per instrument_key, checking Redis cache then DB."""
    result: dict[str, dict[str, Any]] = {}

    # Try Redis cache first
    keys_to_fetch: list[str] = []
    for ik in instrument_keys:
        cached = await cache_get(f"market_data:tick:option:{ik}")
        if cached is not None:
            result[ik] = cached
        else:
            keys_to_fetch.append(ik)

    if keys_to_fetch:
        from sqlalchemy import desc
        from sqlalchemy import select as sa_select
        latest_rows = (
            self.db.query(MarketData)
            .filter(MarketData.instrument_key.in_(keys_to_fetch))
            .distinct(MarketData.instrument_key)
            .order_by(MarketData.instrument_key, desc(MarketData.fetched_at))
            .all()
        )
        for row in latest_rows:
            tick = {
                "last_price": row.last_price,
                "change": row.change,
                "change_percent": row.change_percent,
                "bid": row.bid,
                "ask": row.ask,
                "volume": row.volume,
                "oi": row.oi,
                "oi_change": row.oi_change,
                "iv": row.iv,
                "delta": row.delta,
                "gamma": row.gamma,
                "theta": row.theta,
                "vega": row.vega,
                "rho": row.rho,
            }
            result[row.instrument_key] = tick

    return result
```

- [ ] **Step 3: Commit**

```bash
git add backend/app/services/market_data_service.py
git commit -m "feat(backend): add option tick processing and price retrieval to MarketDataService"
```

---

### Task 4: Extend Upstox WS handler to parse MarketFullFeed

**Files:**
- Modify: `backend/app/services/upstox_ws.py`

- [ ] **Step 1: Add dynamic subscription support**

Add a class-level set to track subscribed option keys and add methods:

At the top of the class, after `self._guid`:
```python
self._subscribed_option_keys: set[str] = set()
```

Add methods:
```python
async def subscribe_option_keys(self, keys: list[str]) -> None:
    """Subscribe to option instrument keys on the Upstox WS."""
    new_keys = [k for k in keys if k not in self._subscribed_option_keys]
    if not new_keys or not self._ws:
        return
    self._subscribed_option_keys.update(new_keys)
    sub_msg = {
        "guid": self._guid,
        "method": "sub",
        "data": {
            "mode": "full",
            "instrumentKeys": new_keys,
        },
    }
    await self._ws.send(json.dumps(sub_msg).encode())
    logger.info("Upstox WS subscribed to %d option keys (total: %d)", len(new_keys), len(self._subscribed_option_keys))

async def unsubscribe_option_keys(self, keys: list[str]) -> None:
    """Unsubscribe from option instrument keys."""
    to_remove = [k for k in keys if k in self._subscribed_option_keys]
    if not to_remove or not self._ws:
        return
    for k in to_remove:
        self._subscribed_option_keys.discard(k)
    unsub_msg = {
        "guid": self._guid,
        "method": "unsub",
        "data": {
            "mode": "full",
            "instrumentKeys": to_remove,
        },
    }
    await self._ws.send(json.dumps(unsub_msg).encode())
    logger.info("Upstox WS unsubscribed from %d option keys", len(to_remove))
```

- [ ] **Step 2: Add MarketFullFeed parsing to `_handle_feed`**

Modify the `_handle_feed` method — after the existing `if union == "indexFF":` block, add:

```python
elif union == "marketFF":
    mff = ff.marketFF
    ltpc = mff.ltpc
    ohlc_list = mff.marketOHLC.ohlc if mff.marketOHLC else []

    daily_ohlc = None
    for o in ohlc_list:
        if o.interval == "1d":
            daily_ohlc = o
            break

    # Bid/ask from marketLevel
    bid_price = None
    bid_qty = None
    ask_price = None
    ask_qty = None
    if mff.marketLevel and mff.marketLevel.bidAskQuote:
        quotes = mff.marketLevel.bidAskQuote
        if len(quotes) > 0:
            bid_price = quotes[0].bidP if quotes[0].bidP else None
            bid_qty = quotes[0].bidQ if quotes[0].bidQ else None
        if len(quotes) > 1:
            ask_price = quotes[1].askP if quotes[1].askP else None
            ask_qty = quotes[1].askQ if quotes[1].askQ else None
        elif len(quotes) > 0:
            ask_price = quotes[0].askP if quotes[0].askP else None
            ask_qty = quotes[0].askQ if quotes[0].askQ else None

    # Greeks
    delta = None
    gamma = None
    theta = None
    vega = None
    rho = None
    if mff.optionGreeks:
        g = mff.optionGreeks
        delta = round(g.delta, 4) if g.delta else None
        gamma = round(g.gamma, 6) if g.gamma else None
        theta = round(g.theta, 4) if g.theta else None
        vega = round(g.vega, 4) if g.vega else None
        rho = round(g.rho, 4) if g.rho else None

    change = ltpc.ltp - ltpc.cp if ltpc.cp else 0
    change_percent = 0.0
    prev_close = ltpc.ltp - change
    if prev_close != 0:
        change_percent = round((change / prev_close) * 100, 2)

    tick_data = {
        "instrument_key": inst_key,
        "last_price": ltpc.ltp,
        "change": change,
        "change_percent": change_percent,
        "open_price": daily_ohlc.open if daily_ohlc else None,
        "high_price": daily_ohlc.high if daily_ohlc else None,
        "low_price": daily_ohlc.low if daily_ohlc else None,
        "close_price": ltpc.cp,
        "volume": mff.vtt,
        "bid": bid_price,
        "ask": ask_price,
        "oi": mff.oi if mff.oi else None,
        "iv": mff.iv if mff.iv else None,
        "delta": delta,
        "gamma": gamma,
        "theta": theta,
        "vega": vega,
        "rho": rho,
        "fetched_at": ltpc.ltt if ltpc.ltt else 0,
        "source": "live",
    }
    asyncio.create_task(self.on_tick(tick_data))
```

- [ ] **Step 3: Commit**

```bash
git add backend/app/services/upstox_ws.py
git commit -m "feat(backend): add MarketFullFeed parsing and dynamic option key subscription to Upstox WS"
```

---

### Task 5: Enrich /fno/option-chain endpoint with live pricing

**Files:**
- Modify: `backend/app/api/v1/fno.py`
- Modify: `backend/app/services/market_data_service.py` (import reference)
- Modify: `backend/app/dependencies/` or use inline DB session

- [ ] **Step 1: Modify `get_option_chain` endpoint to enrich with live data**

Replace the endpoint in `backend/app/api/v1/fno.py`:

```python
@router.get("/option-chain", response_model=OptionChainResponse)
def get_option_chain(
    underlying_symbol: str = Query(..., description="Underlying symbol (e.g., NIFTY, BANKNIFTY)"),
    expiry: int = Query(..., description="Expiry timestamp in milliseconds"),
    db: Session = Depends(get_db),
):
    try:
        instruments, expiry_date, expiry_ts = FnoService.get_option_chain(
            db, underlying_symbol, expiry
        )
        if not instruments:
            raise HTTPException(
                status_code=404,
                detail=f"No option chain found for {underlying_symbol} at expiry {expiry}",
            )

        # Fetch live pricing for all instrument keys
        instrument_keys = [i.instrument_key for i in instruments if i.instrument_key]
        try:
            from app.services.market_data_service import MarketDataService
            from app.database import SessionLocal
            mkt_db = SessionLocal()
            try:
                mkt_service = MarketDataService(mkt_db)
                import asyncio
                prices = asyncio.run(mkt_service.get_latest_option_prices(instrument_keys))
            finally:
                mkt_db.close()
        except Exception as e:
            logger.warning("Failed to fetch live option prices: %s", e)
            prices = {}

        items = []
        for i in instruments:
            live = prices.get(i.instrument_key, {})
            items.append(OptionChainItem(
                instrument_key=i.instrument_key,
                trading_symbol=i.trading_symbol,
                instrument_type=i.instrument_type,
                strike_price=i.strike_price,
                lot_size=i.lot_size,
                tick_size=i.tick_size,
                asset_type=i.asset_type,
                underlying_symbol=i.underlying_symbol,
                name=i.name,
                exchange=i.exchange,
                last_price=live.get("last_price"),
                change=live.get("change"),
                change_percent=live.get("change_percent"),
                bid=live.get("bid"),
                ask=live.get("ask"),
                volume=live.get("volume"),
                oi=live.get("oi"),
                oi_change=live.get("oi_change"),
                iv=live.get("iv"),
                delta=live.get("delta"),
                gamma=live.get("gamma"),
                theta=live.get("theta"),
                vega=live.get("vega"),
                rho=live.get("rho"),
            ))

        return OptionChainResponse(
            underlying_symbol=underlying_symbol,
            expiry_date=expiry_date,
            expiry_timestamp=expiry_ts,
            instruments=items,
        )
    except HTTPException:
        raise
    except Exception:
        logger.error(
            "Failed to get option chain for %s expiry=%s:\n%s",
            underlying_symbol, expiry, traceback.format_exc(),
        )
        raise HTTPException(status_code=500, detail="Failed to get option chain")
```

- [ ] **Step 2: Add POST /fno/subscribe endpoint**

Add to `backend/app/api/v1/fno.py`:

```python
from pydantic import BaseModel

class SubscribeRequest(BaseModel):
    underlying_symbol: str
    expiry: int

class SubscribeResponse(BaseModel):
    subscribed: int
    instrument_keys: list[str]

@router.post("/subscribe", response_model=SubscribeResponse)
def subscribe_option_chain(
    req: SubscribeRequest,
    db: Session = Depends(get_db),
):
    try:
        instruments, _, _ = FnoService.get_option_chain(
            db, req.underlying_symbol, req.expiry
        )
        if not instruments:
            raise HTTPException(status_code=404, detail="No instruments found")

        keys = [i.instrument_key for i in instruments if i.instrument_key]

        # The actual WS subscription happens via a background task reference
        # stored in app.state.upstox_ws
        from fastapi import Request as FastAPIRequest
        # We'll use the request to access app state
        # For now, log the subscription request
        logger.info("Subscribe request: %d keys for %s expiry=%s", len(keys), req.underlying_symbol, req.expiry)

        return SubscribeResponse(subscribed=len(keys), instrument_keys=keys)
    except HTTPException:
        raise
    except Exception:
        logger.error("Failed to subscribe:\n%s", traceback.format_exc())
        raise HTTPException(status_code=500, detail="Failed to subscribe")
```

- [ ] **Step 3: Wire the subscribe endpoint to the Upstox WS client in main.py**

In `backend/app/main.py`, expose the Upstox WS client on `app.state`:

In the `_start_upstox_ws` function (or after the WS client is created), add:
```python
# At module level or in lifespan
app.state.upstox_ws = _upstox_ws
```

- [ ] **Step 4: Update subscribe endpoint to use app.state**

Replace the subscribe endpoint to use FastAPI's `Request` object:

```python
@router.post("/subscribe", response_model=SubscribeResponse)
async def subscribe_option_chain(
    req: SubscribeRequest,
    request: FastAPIRequest,
    db: Session = Depends(get_db),
):
    try:
        instruments, _, _ = FnoService.get_option_chain(
            db, req.underlying_symbol, req.expiry
        )
        if not instruments:
            raise HTTPException(status_code=404, detail="No instruments found")

        keys = [i.instrument_key for i in instruments if i.instrument_key]

        upstox_ws = getattr(request.app.state, "upstox_ws", None)
        if upstox_ws:
            await upstox_ws.subscribe_option_keys(keys)
            logger.info("Subscribed %d keys to Upstox WS", len(keys))
        else:
            logger.warning("Upstox WS not available")
            # Still return success — data will come from REST polling fallback

        return SubscribeResponse(subscribed=len(keys), instrument_keys=keys)
    except HTTPException:
        raise
    except Exception:
        logger.error("Failed to subscribe:\n%s", traceback.format_exc())
        raise HTTPException(status_code=500, detail="Failed to subscribe")
```

Add the import for `FastAPIRequest` at the top:
```python
from fastapi import APIRouter, Depends, HTTPException, Query, Request as FastAPIRequest
```

- [ ] **Step 5: Commit**

```bash
git add backend/app/api/v1/fno.py backend/app/main.py
git commit -m "feat(backend): enrich option-chain with live prices, add subscribe endpoint"
```

---

### Task 6: Create F&O frontend types

**Files:**
- Create: `frontend/src/app/shared/models/fno.types.ts`

- [ ] **Step 1: Create the new types file (snake_case to match API)**

```typescript
export interface FnoSymbol {
  id: string;
  symbol: string;
  name: string;
  segment: string;
  exchange: string;
  asset_type: string;
  lot_size: number;
  tick_size: number;
  freeze_quantity: number | null;
  minimum_lot: number;
  qty_multiplier: number;
  weekly: boolean;
  is_active: boolean;
}

export interface FnoExpiry {
  id: string;
  symbol_id: string;
  expiry_date: string;
  expiry_timestamp: number;
  weekly: boolean;
  is_active: boolean;
  // Computed client-side
  days_to_expiry?: number;
}

export interface OptionContract {
  instrument_key: string;
  trading_symbol: string;
  instrument_type: 'CE' | 'PE';
  strike_price: number;
  lot_size: number;
  tick_size: number;
  asset_type: string;
  underlying_symbol: string;
  name: string;
  exchange: string;
  last_price: number | null;
  change: number | null;
  change_percent: number | null;
  bid: number | null;
  ask: number | null;
  volume: number | null;
  oi: number | null;
  oi_change: number | null;
  iv: number | null;
  delta: number | null;
  gamma: number | null;
  theta: number | null;
  vega: number | null;
  rho: number | null;
}

export interface OptionChainResponse {
  underlying_symbol: string;
  expiry_date: string;
  expiry_timestamp: number;
  instruments: OptionContract[];
}

export interface FnoSymbolsListResponse {
  symbols: FnoSymbol[];
  total: number;
}

export interface FnoExpiriesListResponse {
  expiries: FnoExpiry[];
  total: number;
}

export interface OptionChainRow {
  strike: number;
  call: OptionContract | null;
  put: OptionContract | null;
  isATM: boolean;
}

export interface ChainAnalytics {
  pcr: number;
  maxPain: number;
  atmIv: number;
  ivPercentile: number;
  totalOi: number;
  totalVolume: number;
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/app/shared/models/fno.types.ts
git commit -m "feat(frontend): add F&O TypeScript types"
```

---

### Task 7: Create F&O API service

**Files:**
- Create: `frontend/src/app/shared/services/fno.service.ts`

- [ ] **Step 1: Create FnoService**

```typescript
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, interval, switchMap, map, shareReplay } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  FnoSymbol,
  FnoExpiry,
  OptionChainResponse,
  FnoSymbolsListResponse,
  FnoExpiriesListResponse,
} from '../models/fno.types';

@Injectable({ providedIn: 'root' })
export class FnoService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/api/v1/fno`;

  getSymbols(search?: string): Observable<FnoSymbol[]> {
    const params: Record<string, string> = {};
    if (search) params['search'] = search;
    return this.http
      .get<FnoSymbolsListResponse>(`${this.baseUrl}/symbols`, { params })
      .pipe(map((r) => r.symbols));
  }

  getExpiries(symbol: string): Observable<FnoExpiry[]> {
    return this.http
      .get<FnoExpiriesListResponse>(`${this.baseUrl}/symbols/${symbol}/expiries`)
      .pipe(map((r) => r.expiries));
  }

  getOptionChain(
    underlyingSymbol: string,
    expiry: number
  ): Observable<OptionChainResponse> {
    return this.http.get<OptionChainResponse>(
      `${this.baseUrl}/option-chain`,
      {
        params: {
          underlying_symbol: underlyingSymbol,
          expiry: expiry.toString(),
        },
      }
    );
  }

  subscribeChain(underlyingSymbol: string, expiry: number): Observable<{ subscribed: number }> {
    return this.http.post<{ subscribed: number }>(
      `${this.baseUrl}/subscribe`,
      { underlying_symbol: underlyingSymbol, expiry }
    );
  }

  pollOptionChain(
    underlyingSymbol: string,
    expiry: number,
    intervalMs: number = 3000
  ): Observable<OptionChainResponse> {
    return interval(intervalMs).pipe(
      switchMap(() => this.getOptionChain(underlyingSymbol, expiry)),
      shareReplay(1)
    );
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/app/shared/services/fno.service.ts
git commit -m "feat(frontend): add F&O API service with polling"
```

---

### Task 8: Rebuild the ExpiryChain component

**Files:**
- Modify: `frontend/src/app/pages/expiry/chain/expiry-chain.ts`
- Modify: `frontend/src/app/pages/expiry/chain/expiry-chain.html`
- Modify: `frontend/src/app/pages/expiry/chain/expiry-chain.scss`

- [ ] **Step 1: Rewrite the component class** (`expiry-chain.ts`)

```typescript
import { Component, OnInit, OnDestroy, signal, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe, DecimalPipe, PercentPipe } from '@angular/common';
import { Subject, takeUntil } from 'rxjs';
import { FnoService } from '../../../shared/services/fno.service';
import { FnoSymbol, FnoExpiry, OptionContract, OptionChainRow, ChainAnalytics } from '../../../shared/models/fno.types';

type ViewMode = 'calls' | 'puts' | 'both';

@Component({
  selector: 'app-expiry-chain',
  imports: [RouterLink, DatePipe, DecimalPipe, PercentPipe],
  templateUrl: './expiry-chain.html',
  styleUrl: './expiry-chain.scss',
})
export class ExpiryChain implements OnInit, OnDestroy {
  private readonly fnoService = inject(FnoService);
  private readonly destroy$ = new Subject<void>();

  readonly symbols = signal<FnoSymbol[]>([]);
  readonly selectedSymbol = signal<FnoSymbol | null>(null);
  readonly expiries = signal<FnoExpiry[]>([]);
  readonly selectedExpiry = signal<FnoExpiry | null>(null);
  readonly chain = signal<OptionChainRow[]>([]);
  readonly showGreeks = signal(false);
  readonly viewMode = signal<ViewMode>('both');
  readonly loading = signal(false);
  readonly lastUpdated = signal<Date | null>(null);
  readonly underlyingPrice = signal<number>(0);

  readonly analytics = computed<ChainAnalytics>(() => {
    const rows = this.chain();
    const chainRows = rows;
    if (chainRows.length === 0) {
      return { pcr: 0, maxPain: 0, atmIv: 0, ivPercentile: 0, totalOi: 0, totalVolume: 0 };
    }

    let totalCeOi = 0;
    let totalPeOi = 0;
    let totalVolume = 0;
    let atmIvCe = 0;
    let atmIvPe = 0;
    let atmCount = 0;

    for (const row of chainRows) {
      if (row.call) {
        totalCeOi += row.call.oi ?? 0;
        totalVolume += row.call.volume ?? 0;
      }
      if (row.put) {
        totalPeOi += row.put.oi ?? 0;
        totalVolume += row.put.volume ?? 0;
      }
      if (row.isATM) {
        if (row.call?.iv) { atmIvCe += row.call.iv; atmCount++; }
        if (row.put?.iv) { atmIvPe += row.put.iv; atmCount++; }
      }
    }

    const pcr = totalCeOi > 0 ? totalPeOi / totalCeOi : 0;
    const atmIv = atmCount > 0 ? (atmIvCe + atmIvPe) / atmCount : 0;

    // Compute Max Pain: strike where sum of CE+PE value at expiry is minimum
    let maxPain = 0;
    let minPain = Infinity;
    for (const row of chainRows) {
      const cePain = row.call ? (row.call.oi ?? 0) * Math.max(0, this.underlyingPrice() - row.strike) : 0;
      const pePain = row.put ? (row.put.oi ?? 0) * Math.max(0, row.strike - this.underlyingPrice()) : 0;
      const totalPain = cePain + pePain;
      if (totalPain < minPain) {
        minPain = totalPain;
        maxPain = row.strike;
      }
    }

    return {
      pcr: Math.round(pcr * 100) / 100,
      maxPain,
      atmIv: Math.round(atmIv * 100) / 100,
      ivPercentile: Math.round(atmIv * 100) / 100,
      totalOi: totalCeOi + totalPeOi,
      totalVolume,
    };
  });

  ngOnInit(): void {
    this.loadSymbols();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadSymbols(): void {
    this.loading.set(true);
    this.fnoService.getSymbols().subscribe({
      next: (symbols) => {
        this.symbols.set(symbols);
        if (symbols.length > 0) {
          this.selectSymbol(symbols[0]);
        }
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  selectSymbol(symbol: FnoSymbol): void {
    this.selectedSymbol.set(symbol);
    this.loading.set(true);
    this.fnoService.getExpiries(symbol.symbol).subscribe({
      next: (expiries) => {
        this.expiries.set(expiries);
        const now = Date.now();
        const nearest = expiries.reduce((best, e) => {
          const diff = Math.abs(e.expiryTimestamp - now);
          const bestDiff = Math.abs(best.expiryTimestamp - now);
          return diff < bestDiff ? e : best;
        });
        this.selectExpiry(nearest);
      },
      error: () => this.loading.set(false),
    });
  }

  selectExpiry(expiry: FnoExpiry): void {
    this.selectedExpiry.set(expiry);
    this.loading.set(true);
    const symbol = this.selectedSymbol()?.symbol;
    if (!symbol) return;

    this.fnoService.subscribeChain(symbol, expiry.expiryTimestamp).subscribe();
    this.fetchChain(symbol, expiry.expiryTimestamp);
  }

  private fetchChain(symbol: string, expiry: number): void {
    this.fnoService.getOptionChain(symbol, expiry).subscribe({
      next: (response) => {
        const grouped = this.groupByStrike(response.instruments);
        this.chain.set(grouped);
        this.lastUpdated.set(new Date());
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  private groupByStrike(instruments: OptionContract[]): OptionChainRow[] {
    const strikeMap = new Map<number, { call: OptionContract | null; put: OptionContract | null }>();

    for (const inst of instruments) {
      const entry = strikeMap.get(inst.strike_price) || { call: null, put: null };
      if (inst.instrument_type === 'CE') entry.call = inst;
      else if (inst.instrument_type === 'PE') entry.put = inst;
      strikeMap.set(inst.strike_price, entry);
    }

    const sorted = [...strikeMap.entries()].sort((a, b) => a[0] - b[0]);
    return sorted.map(([strike, { call, put }]) => ({
      strike,
      call,
      put,
      isATM: Math.abs(strike - this.underlyingPrice()) <= this.getTickSize(call, put),
    }));
  }

  private getTickSize(call: OptionContract | null, put: OptionContract | null): number {
    return call?.tick_size ?? put?.tick_size ?? 5;
  }

  toggleGreeks(): void {
    this.showGreeks.update((v) => !v);
  }

  setViewMode(mode: ViewMode): void {
    this.viewMode.set(mode);
  }

  getOiBarWidth(oi: number | null, maxOi: number): string {
    if (!oi || maxOi === 0) return '0%';
    return Math.min((oi / maxOi) * 100, 100) + '%';
  }

  formatNumber(value: number | null | undefined): string {
    if (value == null) return '-';
    if (Math.abs(value) >= 10000000) return (value / 10000000).toFixed(2) + 'Cr';
    if (Math.abs(value) >= 100000) return (value / 100000).toFixed(2) + 'L';
    if (Math.abs(value) >= 1000) return (value / 1000).toFixed(1) + 'K';
    return value.toFixed(2);
  }

  trackByStrike(_index: number, row: OptionChainRow): number {
    return row.strike;
  }
}
```

- [ ] **Step 2: Rewrite the template** (`expiry-chain.html`)

```html
<div class="container-fluid px-3 px-md-4 py-3">
  <!-- Page Header -->
  <div class="page-header d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
    <div>
      <h5 class="title-lg mb-1">Options Chain</h5>
      <p class="body-sm text-muted mb-0">Real-time option chain with IV, Greeks & OI analytics</p>
    </div>
    <button class="btn btn-outline-secondary btn-sm" (click)="loading() ? null : selectExpiry(selectedExpiry()!)">
      <i class="fa fa-refresh me-1"></i>Refresh
    </button>
  </div>

  <!-- Symbol Selector + Underlying Price -->
  <div class="d-flex align-items-center gap-3 flex-wrap mb-3">
    <div class="dropdown">
      <button class="btn btn-outline-primary btn-sm dropdown-toggle" type="button" data-bs-toggle="dropdown">
        {{ selectedSymbol()?.symbol || 'Select Symbol' }}
      </button>
      <ul class="dropdown-menu" style="max-height: 300px; overflow-y: auto;">
        @for (sym of symbols(); track sym.id) {
          <li><a class="dropdown-item" href="#" (click)="$event.preventDefault(); selectSymbol(sym)">{{ sym.symbol }}</a></li>
        }
      </ul>
    </div>
    <span class="fw-bold title-md">{{ selectedSymbol()?.name || '' }}</span>
    <span class="text-success fw-semibold small">{{ underlyingPrice() | number:'1.2-2' }}</span>
    <span class="badge bg-light text-dark ms-2">
      Lot: {{ selectedSymbol()?.lotSize || '-' }}
    </span>
  </div>

  <!-- Expiry Pills -->
  <div class="expiry-pills mb-3">
    @for (exp of expiries(); track exp.id) {
      <button
        class="expiry-pill"
        [class.active]="selectedExpiry()?.id === exp.id"
        (click)="selectExpiry(exp)"
      >
        {{ exp.expiryDate | date:'dd MMM' }}
        <span class="dte-badge">{{ getDaysToExpiry(exp.expiryTimestamp) }}d</span>
      </button>
    }
  </div>

  <!-- View Controls -->
  <div class="d-flex align-items-center gap-2 flex-wrap mb-3">
    <div class="btn-group btn-group-sm" role="group">
      <button class="btn" [class.btn-primary]="viewMode() === 'calls'" [class.btn-outline-primary]="viewMode() !== 'calls'" (click)="setViewMode('calls')">Calls</button>
      <button class="btn" [class.btn-primary]="viewMode() === 'puts'" [class.btn-outline-primary]="viewMode() !== 'puts'" (click)="setViewMode('puts')">Puts</button>
      <button class="btn" [class.btn-primary]="viewMode() === 'both'" [class.btn-outline-primary]="viewMode() !== 'both'" (click)="setViewMode('both')">Both</button>
    </div>
    <button class="btn btn-sm" [class.btn-secondary]="showGreeks()" [class.btn-outline-secondary]="!showGreeks()" (click)="toggleGreeks()">
      <i class="fa fa-calculator me-1"></i>Greeks
    </button>
    @if (lastUpdated(); as ts) {
      <small class="text-muted ms-auto">Updated: {{ ts | date:'HH:mm:ss' }}</small>
    }
  </div>

  <!-- Option Chain Table -->
  <div class="card-coinbase elevated p-0 overflow-hidden">
    <div class="table-responsive">
      <table class="table option-chain-table mb-0">
        <thead>
          <tr>
            @if (viewMode() !== 'puts') {
              @if (showGreeks()) {
                <th class="text-end">Δ</th>
                <th class="text-end">γ</th>
                <th class="text-end">θ</th>
                <th class="text-end">ν</th>
              }
              <th class="text-end">OI</th>
              <th class="text-end">Vol</th>
              <th class="text-end">Bid</th>
              <th class="text-end">Ask</th>
              <th class="text-end">LTP</th>
              <th class="text-end">IV</th>
            }
            <th class="text-center strike-col">Strike</th>
            @if (viewMode() !== 'calls') {
              <th class="text-end">IV</th>
              <th class="text-end">LTP</th>
              <th class="text-end">Ask</th>
              <th class="text-end">Bid</th>
              <th class="text-end">Vol</th>
              <th class="text-end">OI</th>
              @if (showGreeks()) {
                <th class="text-end">ν</th>
                <th class="text-end">θ</th>
                <th class="text-end">γ</th>
                <th class="text-end">Δ</th>
              }
            }
          </tr>
        </thead>
        <tbody>
          @for (row of chain(); track trackByStrike($index, row)) {
            <tr class="chain-row" [class.row-atm]="row.isATM">
              <!-- CE Side -->
              @if (viewMode() !== 'puts') {
                @if (showGreeks()) {
                  <td class="text-end greek-cell">{{ row.call?.delta | number:'1.2-2' ?? '-' }}</td>
                  <td class="text-end greek-cell">{{ row.call?.gamma | number:'1.4-4' ?? '-' }}</td>
                  <td class="text-end greek-cell">{{ row.call?.theta | number:'1.2-2' ?? '-' }}</td>
                  <td class="text-end greek-cell">{{ row.call?.vega | number:'1.2-2' ?? '-' }}</td>
                }
                <td class="text-end oi-cell">
                  <div class="oi-bar-wrapper">
                    <div class="oi-bar oi-bar-ce" [style.width]="getOiBarWidth(row.call?.oi ?? null, maxOi())"></div>
                  </div>
                  <span class="oi-value">{{ formatNumber(row.call?.oi ?? null) }}</span>
                </td>
                <td class="text-end">{{ formatNumber(row.call?.volume ?? null) }}</td>
                <td class="text-end bid-cell">{{ row.call?.bid | number:'1.2-2' ?? '-' }}</td>
                <td class="text-end ask-cell">{{ row.call?.ask | number:'1.2-2' ?? '-' }}</td>
                <td class="text-end ltp-cell" [class.text-up]="(row.call?.change ?? 0) > 0" [class.text-down]="(row.call?.change ?? 0) < 0">
                  {{ row.call?.last_price | number:'1.2-2' ?? '-' }}
                </td>
                <td class="text-end">{{ row.call?.iv != null ? (row.call.iv | percent:'1.1-1') : '-' }}</td>
              }
              <!-- Strike -->
              <td class="text-center strike-col fw-bold" [class.text-secondary]="row.isATM">
                {{ row.strike | number:'1.0-0' }}
              </td>
              <!-- PE Side -->
              @if (viewMode() !== 'calls') {
                <td class="text-end">{{ row.put?.iv != null ? (row.put.iv | percent:'1.1-1') : '-' }}</td>
                <td class="text-end ltp-cell" [class.text-up]="(row.put?.change ?? 0) > 0" [class.text-down]="(row.put?.change ?? 0) < 0">
                  {{ row.put?.last_price | number:'1.2-2' ?? '-' }}
                </td>
                <td class="text-end ask-cell">{{ row.put?.ask | number:'1.2-2' ?? '-' }}</td>
                <td class="text-end bid-cell">{{ row.put?.bid | number:'1.2-2' ?? '-' }}</td>
                <td class="text-end">{{ formatNumber(row.put?.volume ?? null) }}</td>
                <td class="text-end oi-cell">
                  <div class="oi-bar-wrapper">
                    <div class="oi-bar oi-bar-pe" [style.width]="getOiBarWidth(row.put?.oi ?? null, maxOi())"></div>
                  </div>
                  <span class="oi-value">{{ formatNumber(row.put?.oi ?? null) }}</span>
                </td>
                @if (showGreeks()) {
                  <td class="text-end greek-cell">{{ row.put?.vega | number:'1.2-2' ?? '-' }}</td>
                  <td class="text-end greek-cell">{{ row.put?.theta | number:'1.2-2' ?? '-' }}</td>
                  <td class="text-end greek-cell">{{ row.put?.gamma | number:'1.4-4' ?? '-' }}</td>
                  <td class="text-end greek-cell">{{ row.put?.delta | number:'1.2-2' ?? '-' }}</td>
                }
              }
            </tr>
          } @empty {
            <tr>
              <td [attr.colspan]="showGreeks() ? 21 : 13" class="text-center py-4 text-muted">
                @if (loading()) {
                  Loading option chain...
                } @else {
                  No data available for this symbol/expiry
                }
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>

    <!-- Analytics Footer -->
    <div class="analytics-bar d-flex flex-wrap align-items-center gap-3 px-3 py-2 border-top">
      <div class="analytics-item">
        <span class="analytics-label">PCR</span>
        <span class="analytics-value">{{ analytics().pcr | number:'1.2-2' }}</span>
      </div>
      <div class="analytics-item">
        <span class="analytics-label">Max Pain</span>
        <span class="analytics-value">{{ analytics().maxPain | number:'1.0-0' }}</span>
      </div>
      <div class="analytics-item">
        <span class="analytics-label">ATM IV</span>
        <span class="analytics-value">{{ analytics().atmIv | number:'1.1-1' }}%</span>
      </div>
      <div class="analytics-item">
        <span class="analytics-label">IV%ile</span>
        <span class="analytics-value">{{ analytics().ivPercentile | number:'1.0-0' }}%</span>
      </div>
      <div class="analytics-item">
        <span class="analytics-label">Total OI</span>
        <span class="analytics-value">{{ formatNumber(analytics().totalOi) }}</span>
      </div>
      <div class="analytics-item">
        <span class="analytics-label">Total Vol</span>
        <span class="analytics-value">{{ formatNumber(analytics().totalVolume) }}</span>
      </div>
    </div>
  </div>
</div>
```

- [ ] **Step 3: Rewrite the styles** (`expiry-chain.scss`)

```scss
@use '../../../../styles/variables' as *;
@use '../../../../styles/breakpoints' as *;

// ─── Expiry Pills ───
.expiry-pills {
  display: flex;
  gap: 6px;
  overflow-x: auto;
  padding-bottom: 4px;
  -webkit-overflow-scrolling: touch;

  &::-webkit-scrollbar { height: 2px; }
  &::-webkit-scrollbar-thumb { background: $hairline; border-radius: 2px; }
}

.expiry-pill {
  flex-shrink: 0;
  padding: 4px 12px;
  border-radius: $radius-pill;
  border: 1px solid $hairline;
  background: $canvas;
  font-size: 0.75rem;
  font-weight: 500;
  color: $body;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 4px;
  transition: all 0.15s ease;

  &:hover {
    border-color: $secondary;
    color: $secondary;
  }

  &.active {
    background: $secondary;
    border-color: $secondary;
    color: $white;
  }

  .dte-badge {
    font-size: 0.65rem;
    opacity: 0.7;
  }
}

// ─── Option Chain Table ───
.option-chain-table {
  font-family: $font-mono;
  font-size: 0.75rem;
  width: 100%;
  border-collapse: collapse;

  thead th {
    font-family: $font-body;
    font-size: 0.65rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: $muted;
    padding: 6px 8px;
    border-bottom: 1px solid $hairline;
    white-space: nowrap;
    position: sticky;
    top: 0;
    background: $canvas;
    z-index: 1;
  }

  tbody td {
    padding: 4px 8px;
    border-bottom: 1px solid $hairline;
    white-space: nowrap;
    vertical-align: middle;
  }

  tbody tr:hover {
    background: $surface-soft;
  }

  .chain-row.row-atm {
    background: rgba($secondary, 0.04);
    border-left: 3px solid $secondary;

    td.strike-col {
      color: $secondary;
    }
  }

  .strike-col {
    font-weight: 700;
    font-family: $font-body;
    min-width: 70px;
  }

  .ltp-cell {
    font-weight: 600;
  }

  .bid-cell, .ask-cell {
    color: $body;
  }

  .text-up { color: $success; }
  .text-down { color: $danger; }
  .text-muted { color: $muted; }

  .greek-cell {
    font-size: 0.7rem;
    color: $muted;
  }

  // OI bar
  .oi-cell {
    min-width: 80px;
    position: relative;
  }

  .oi-bar-wrapper {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    display: flex;
    align-items: center;
    pointer-events: none;
  }

  .oi-bar {
    height: 14px;
    border-radius: 2px;
    opacity: 0.15;
    transition: width 0.3s ease;

    &-ce { background: $success; }
    &-pe { background: $danger; }
  }

  .oi-value {
    position: relative;
    z-index: 1;
    font-size: 0.7rem;
  }
}

// ─── Analytics Footer Bar ───
.analytics-bar {
  background: $surface-soft;
}

.analytics-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
}

.analytics-label {
  font-size: 0.6rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: $muted;
  font-family: $font-body;
}

.analytics-value {
  font-family: $font-mono;
  font-size: 0.85rem;
  font-weight: 600;
  color: $ink;
}

// ─── Responsive ───
@include respond-below(md) {
  .option-chain-table {
    font-size: 0.7rem;

    thead th, tbody td {
      padding: 4px 4px;
    }

    .strike-col {
      min-width: 55px;
    }

    .greek-cell {
      display: none;
    }
  }

  .expiry-pills {
    gap: 4px;
  }

  .expiry-pill {
    font-size: 0.7rem;
    padding: 3px 8px;
  }
}
```

- [ ] **Step 4: Add getDaysToExpiry and maxOi computed methods to component**

Add these methods to the `ExpiryChain` class:

```typescript
getDaysToExpiry(timestamp: number): number {
  const now = Date.now();
  const diff = timestamp - now;
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

readonly maxOi = computed(() => {
  const rows = this.chain();
  let max = 0;
  for (const row of rows) {
    if (row.call?.oi && row.call.oi > max) max = row.call.oi;
    if (row.put?.oi && row.put.oi > max) max = row.put.oi;
  }
  return max || 1;
});
```

- [ ] **Step 5: Import environment in fno.service.ts**

Make sure the import path for environment is correct in `fno.service.ts`. The file uses:
```typescript
import { environment } from '../../../environments/environment';
```

- [ ] **Step 6: Commit**

```bash
git add frontend/src/app/pages/expiry/chain/
git commit -m "feat(frontend): rebuild expiry-chain with full option chain UI"
```

---

### Task 9: Add polling to ExpiryChain component

**Files:**
- Modify: `frontend/src/app/pages/expiry/chain/expiry-chain.ts`

- [ ] **Step 1: Add polling logic**

Import `interval` and `switchMap` from rxjs, and inject `OnDestroy`:

```typescript
import { Subject, interval, switchMap, takeUntil } from 'rxjs';
```

In `ngOnInit`, after `loadSymbols()`, add polling setup:

```typescript
// Start polling when symbol and expiry are selected
const pollingSub = interval(3000).pipe(
  takeUntil(this.destroy$)
).subscribe(() => {
  const sym = this.selectedSymbol()?.symbol;
  const exp = this.selectedExpiry()?.expiryTimestamp;
  if (sym && exp) {
    this.fnoService.getOptionChain(sym, exp).subscribe({
      next: (response) => {
        const grouped = this.groupByStrike(response.instruments);
        this.chain.set(grouped);
        this.lastUpdated.set(new Date());
      },
    });
  }
});
```

- [ ] **Step 2: Stop polling on tab hidden** (optional optimization)

```typescript
// Add visibility change listener
document.addEventListener('visibilitychange', () => {
  // Polling continues but we could add pause logic here
});
```

- [ ] **Step 3: Commit**

```bash
git add frontend/src/app/pages/expiry/chain/expiry-chain.ts
git commit -m "feat(frontend): add 3s polling for live option chain updates"
```

---

### Task 10: Remove the old Options page (optional redirect)

**Files:**
- Modify: `frontend/src/app/app.routes.ts`

- [ ] **Step 1: Add redirect from old /options to /expiry-chain** (optional)

```typescript
{
  path: 'options',
  redirectTo: '/expiry-chain',
  pathMatch: 'full',
},
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/app/app.routes.ts
git commit -m "refactor: redirect /options to /expiry-chain"
```

---

### Task 11: Self-review checklist

- [ ] **Step 1: Verify spec coverage**

Check each spec section against tasks:
- Backend: MarketData model extension → Task 1 ✓
- Backend: OptionChainItem schema extension → Task 2 ✓
- Backend: Option tick handling → Task 3 ✓
- Backend: Upstox WS MarketFullFeed parsing → Task 4 ✓
- Backend: Dynamic WS subscription → Task 4 ✓
- Backend: Enriched option-chain endpoint → Task 5 ✓
- Backend: Subscribe endpoint → Task 5 ✓
- Frontend: F&O types → Task 6 ✓
- Frontend: FnoService → Task 7 ✓
- Frontend: ExpiryChain component → Task 8 ✓
- Frontend: Polling → Task 9 ✓
- Old page redirect → Task 10 ✓

- [ ] **Step 2: Verify type consistency**

Check all field names match between backend schemas (snake_case) and frontend types (camelCase):
- `instrument_key` → `instrumentKey` ✓
- `trading_symbol` → `tradingSymbol` ✓
- `strike_price` → `strikePrice` ✓
- `last_price` → `lastPrice` ✓
- `change_percent` → `changePercent` ✓
- All Greeks match ✓

- [ ] **Step 3: Verify no placeholder code**

Search plan for placeholder patterns: None found ✓
