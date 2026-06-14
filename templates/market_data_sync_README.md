# Market Data Sync + Quant Warehouse

**Port:** 8003 (FastAPI) · **Metrics:** 9100 (Prometheus) · **Stack:** Python 3.13 · **Timezone:** IST (Asia/Kolkata)

Background data pipeline for [arinedge.com](https://arinedge.com) — syncs Indian equity/F&O market data from NSE, yfinance, Upstox, MFAPI/AMFI, and OpenRouter. Computes 50+ technical/fundamental metrics, 8-factor exposures, 10 proprietary 0–100 scores, cross-sectional percentile rankings, and runs 22 dynamic scanners across 5 levels.

---

## Table of Contents

1. [Architecture](#architecture)
2. [Service Topology](#service-topology)
3. [Startup Flow](#startup-flow)
4. [Data Sources](#data-sources)
5. [Pipeline Layers](#pipeline-layers)
6. [Database Schema](#database-schema)
7. [Quant Engine](#quant-engine)
8. [Scanner Framework](#scanner-framework)
9. [Scoring & Ranking](#scoring--ranking)
10. [API Reference](#api-reference)
11. [Scheduler & Jobs](#scheduler--jobs)
12. [Celery Task Queue](#celery-task-queue)
13. [Cache Layer](#cache-layer)
14. [Monitoring & Observability](#monitoring--observability)
15. [Security Considerations](#security-considerations)
16. [Deployment](#deployment)
17. [Environment Variables](#environment-variables)
18. [Development Setup](#development-setup)
19. [Operations Runbook](#operations-runbook)
20. [Changelog](#changelog)

---

## Architecture

```mermaid
graph TB
    subgraph "Data Sources"
        NS[nselib<br/>FII/OI/Turnover]
        YF[yfinance<br/>Prices/Financials]
        UX[Upstox API<br/>Options/IPO/Smartlists]
        MF[MFAPI + AMFI<br/>NAV/Schemes]
        OR[OpenRouter<br/>News/Analysis]
    end

    subgraph "Sync Layer"
        COLL[5 Collectors<br/>FII · FO · Cash · OI · Vol]
        BPS[BulkPriceSync<br/>2100+ EQ · 3 workers]
        US[Upstox Sync<br/>Options · Data · IPO]
        MFS[MF Sync<br/>Schemes · NAV]
        NSV[News Service<br/>LLM Summarization]
        LS[LLM Service<br/>Stock Analysis]
    end

    subgraph "Quant Warehouse"
        QE[QuantEngine<br/>50+ Metrics]
        FE[FactorEngine<br/>8 Factor Exposures]
        SE[ScoringEngine<br/>10 Scores 0-100]
        RE[RankingsEngine<br/>Percentile Ranks]
    end

    subgraph "Scanners"
        SCE[ScannerEngine<br/>22 Scanners · 5 Levels]
    end

    subgraph "SEO"
        SEO[SEOEngine<br/>50k+ Pages]
    end

    subgraph "Storage"
        PG[(PostgreSQL)]
        RD[(Redis)]
    end

    subgraph "API Layer"
        FA[FastAPI · 8003<br/>80+ Endpoints]
    end

    subgraph "Task Queue"
        CW[Celery Worker<br/>4 concurrency]
        CB[Celery Beat<br/>3 periodic tasks]
    end

    NS --> COLL
    YF --> BPS
    UX --> US
    MF --> MFS
    OR --> NSV
    OR --> LS

    COLL --> PG
    BPS --> PG
    US --> PG
    MFS --> PG
    NSV --> PG
    LS --> PG

    PG --> QE
    QE --> FE
    FE --> SE
    SE --> RE
    PG --> SCE

    QE --> PG
    FE --> PG
    SE --> PG
    RE --> PG
    SCE --> PG

    PG --> FA
    PG --> SEO

    RD --- FA
    RD --- CW
    RD --- CB

    CW --> PG
    CB --> CW
```

### Pipeline Layers

| Layer | Description |
|-------|-------------|
| **Sync** | 5 nselib collectors + BulkPriceSync (yfinance, 3-thread pool) + Upstox sync services + MFAPI/AMFI + LLM news/analysis |
| **Quant Warehouse** | QuantEngine (50+ metrics), FactorEngine (8 factors), ScoringEngine (10 scores), RankingsEngine (percentile ranks) |
| **Scanner** | 22 scanners across Basic → Advanced → Quant → Institutional → AI levels |
| **SEO** | Structured page generation for 50k+ URLs with Schema.org + FAQ structured data |
| **Cache** | Redis-backed, 1h default TTL, pattern-based invalidation, NullRedis fallback |
| **Task Queue** | Celery 5.4 with Redis broker, 3 beat tasks, 7 task definitions |
| **Scheduler** | APScheduler BackgroundScheduler, 13 cron/interval jobs tracked via JobTracker |

---

## Service Topology

Four Docker containers deployed via docker-compose:

| Container | Image | Command | Ports |
|-----------|-------|---------|-------|
| `arinedge-api` | Build from Dockerfile | `uvicorn main:app --host 0.0.0.0 --port 8003` | 8003, 9100 |
| `arinedge-celery-worker` | Build from Dockerfile | `celery -A tasks.celery_app worker --concurrency=4` | — |
| `arinedge-celery-beat` | Build from Dockerfile | `celery -A tasks.celery_app beat` | — |
| `arinedge-redis` | `redis:7-alpine` | `redis-server --appendonly yes` | 6379 |

---

## Startup Flow

On container boot, `main.py:lifespan` executes in order:

1. **DB table creation**: `Base.metadata.create_all()` (all 27+ model tables)
2. **Monitoring init**: Prometheus metrics server on :9100, structured JSON stdout logging, OpenTelemetry (if configured)
3. **Service registry seed**: 13 services registered in `service_monitor.service_registry` table
4. **news_extraction_sync table**: Explicit `CREATE TABLE IF NOT EXISTS` for legacy sync tracking
5. **APScheduler start**: 13 jobs scheduled with cron/interval triggers
6. **Conditional auto-backfill** (in background threads):
   - If no `SyncStatus` rows → full nselib backfill from 2015
   - If no `StockPrice` rows → full yfinance bulk price sync
   - If no `OptionChainSnapshot` → Upstox holiday/contract sync
   - If no `SmartlistOption` → Upstox smartlist sync
   - If no `IpoListing` → Upstox IPO sync
   - If no `MutualFundScheme` → full MF scheme + NAV sync

---

## Data Sources

| Source | Data | Method | Schedule | Rate Limit |
|--------|------|--------|----------|------------|
| **nselib** (v2.5) | FII derivatives stats, category turnover (F&O + cash), participant OI & volume | Python library (NSE Bhavcopy) | Daily 18:00 IST | N/A (file-based) |
| **yfinance** (v0.2) | OHLCV prices, financials (BS/IS/CF), holders, earnings, recommendations, targets, insider transactions | yfinance library, ThreadPoolExecutor(3) | Daily 18:00 IST + on-demand | yfinance internal throttle |
| **Upstox REST API** | Option contracts, option chains, smartlists (options/futures/MTF), FII/DII data, OI, change in OI, IPO listings | REST API via Upstox auth (OAuth2) | Options: 5min · Data: 15:31/18:00/10:00 · IPO: 09:00 IST | 400 req/min |
| **MFAPI** (mfapi.in) | Mutual fund scheme list, historical NAV | REST API | On startup + on-demand | N/A |
| **AMFI** | Daily NAV (NAVAll.txt) | CSV download | Midnight 00:00 IST | N/A |
| **OpenRouter** (DeepSeek V4) | AI stock analysis, news summarization | REST API (OpenRouter proxy) | On-demand + news: 09/12/16 IST Mon-Fri | API key-based |

---

## Database Schema

### Registration & Status

| Table | Model File | Description | Est. Rows |
|-------|-----------|-------------|-----------|
| `nse_securities` | `models/nse_security.py` | All NSE EQ securities (~3000+) | 3K |
| `sync_status` | `models/sync_status.py` | Per-collector sync tracking (date, status, rows, errors) | 50K+ |
| `service_registry` | `models/service_monitor.py` | Registered services with display name, type, schedule | 13 |
| `service_runs` | `models/service_monitor.py` | Individual run records (duration, status, records, errors) | High |
| `table_metadata` | `models/service_monitor.py` | Table-level row count, size, last_updated tracking | ~30 |
| `market_status` | `models/market_status.py` | Market open/close state | Daily |
| `market_holidays` | `models/market_holidays.py` | Market holiday calendar | Yearly |

### Market Data (nselib)

| Table | Model File | Description | Est. Rows |
|-------|-----------|-------------|-----------|
| `fii_derivatives_stats` | `models/fii_derivatives_stats.py` | FII derivatives buy/sell stats | 50K+ |
| `fii_activity` | `models/fii_activity.py` | FII cash market activity | 50K+ |
| `dii_activity` | `models/dii_activity.py` | DII cash market activity | 50K+ |
| `category_turnover_fo` | `models/category_turnover.py` | Category-wise F&O turnover | 50K+ |
| `category_turnover_cash` | `models/category_turnover.py` | Category-wise cash turnover | 50K+ |
| `participant_open_interest` | `models/open_interest.py` | Participant-wise open interest | 50K+ |
| `participant_data` | `models/participant_data.py` | Participant volume data | 50K+ |
| `change_in_oi` | `models/change_in_oi.py` | Change in open interest | 50K+ |

### Stock Data (yfinance)

| Table | Model File | Description | Est. Rows |
|-------|-----------|-------------|-----------|
| `stock_prices` | `models/stock_data.py` | Daily OHLCV data per ticker | 10M+ |
| `stock_info` | `models/stock_data.py` | yfinance `info` JSON metadata | 2100 |
| `stock_financials` | `models/stock_data.py` | Financial statements (BS/IS/CF) | 200K |
| `stock_holders` | `models/stock_data.py` | Major holders and institutional ownership | 15K |
| `stock_analysis` | `models/stock_analysis.py` | AI-generated stock analysis via OpenRouter | Variable |

### Upstox Data

| Table | Model File | Description | Est. Rows |
|-------|-----------|-------------|-----------|
| `option_contracts` | `models/option_contracts.py` | Available option contracts | 10K+ |
| `option_chain_snapshots` | `models/option_chain.py` | Option chain snapshots (timestamped) | High |
| `smartlist_options` | `models/smartlist_options.py` | Upstox smartlist: options | Daily |
| `smartlist_futures` | `models/smartlist_futures.py` | Upstox smartlist: futures | Daily |
| `smartlist_mtf` | `models/smartlist_mtf.py` | Upstox smartlist: MTF | Daily |
| `ipo_listings` | `models/ipo.py` | IPO listings and details | Variable |

### Mutual Funds

| Table | Model File | Description | Est. Rows |
|-------|-----------|-------------|-----------|
| `mutual_fund_schemes` | `models/mutual_fund.py` | MF scheme master data | 50K+ |
| `mutual_fund_navs` | `models/mutual_fund.py` | Historical NAV data | 10M+ |

### Market Intelligence

| Table | Model File | Description | Est. Rows |
|-------|-----------|-------------|-----------|
| `market_intelligence_daily` | `models/market_intelligence.py` | Daily breadth, advance/decline, factor strength, regime | 5K |
| `market_news` | `models/market_news.py` | Raw market news articles | High |
| `news_summaries` | `models/news_summary.py` | AI-generated news summaries (pre/mid/post market) | Variable |

### Quant Warehouse (Derived)

| Table | Model File | Description | Est. Rows |
|-------|-----------|-------------|-----------|
| `daily_stock_metrics` | `models/quant_warehouse.py` | 50+ computed technical metrics per ticker/day | 50M+ |
| `daily_factor_metrics` | `models/quant_warehouse.py` | 8 factor exposures (value, quality, growth, etc.) | 50M+ |
| `daily_stock_scores` | `models/quant_warehouse.py` | 10 proprietary scores (0–100) | 50M+ |
| `daily_stock_rankings` | `models/quant_warehouse.py` | Cross-sectional percentile rankings | 50M+ |
| `daily_stock_signals` | `models/quant_warehouse.py` | Generated buy/sell/neutral signals | 10M+ |
| `scanner_results` | `models/quant_warehouse.py` | Dynamic scanner output per scanner/ticker/day | 10M+ |

### Entity Resolution

| Table | Model File | Description |
|-------|-----------|-------------|
| `entities` | `models/entity_routes.py` (in routes) | Resolved canonical entities |
| `entity_aliases` | `models/entity_routes.py` (in routes) | Entity alias mappings |

---

## Quant Engine

### Metrics Computed (daily_stock_metrics)

**Returns:** `daily_return`, `weekly_return`, `monthly_return`, `quarterly_return`, `yearly_return`

**Volatility & Risk:** `hv20`, `hv50`, `hv100`, `hv200`, `atr14`, `beta`, `downside_deviation`, `max_drawdown`, `var95`, `cvar95`

**Momentum:** `rsi14`, `rsi21`, `stochastic_k`, `stochastic_d`, `macd`, `macd_signal`, `macd_hist`, `adx`, `cci`, `roc`

**Trend:** `sma20/50/100/200`, `ema20/50/100/200`

**Volume:** `relative_volume`, `volume_percentile`, `obv`, `vwap`, `delivery_percentile`

**Support/Resistance:** `support1`, `support2`, `resistance1`, `resistance2`

### Factor Model (daily_factor_metrics)

| Factor | Components |
|--------|-----------|
| **Value** | P/E, P/B, EV/EBITDA, EV/Revenue |
| **Quality** | ROE, D/E, Profit Margin, Current Ratio, RSI stability |
| **Growth** | Revenue Growth, Earnings Growth, PEG Ratio |
| **Momentum** | RSI(14), Monthly Return, ROC, ADX |
| **Volatility** | HV(20), HV(50), Beta, ATR% |
| **Liquidity** | Relative Volume, Volume Percentile |
| **Sentiment** | Analyst Recommendations |
| **Ownership** | Institutional %, Insider Activity |

---

## Scanner Framework

### Level 1 — Basic (5 scanners)

| Scanner | Logic |
|---------|-------|
| `rsi_oversold_overbought` | RSI(14) < 30 oversold / > 70 overbought |
| `macd_crossover` | Bullish/bearish MACD histogram crossover |
| `breakout` | Price breaks above R1/R2 pivot levels |
| `gap_up_down` | Gap opening > 1.5% |
| `unusual_volume` | Relative volume > 1.5x, top 20% percentile |

### Level 2 — Advanced (5 scanners)

| Scanner | Logic |
|---------|-------|
| `volatility_contraction` | Mark Minervini VCP pattern |
| `momentum_acceleration` | ROC + Monthly return + RSI acceleration |
| `relative_strength` | O'Neil RS methodology (momentum ranking) |
| `institutional_buying` | Strong institutional score |
| `delivery_breakout` | High delivery volume during breakout |

### Level 3 — Quant (5 scanners)

| Scanner | Logic |
|---------|-------|
| `high_quant_score` | Top quant score percentile |
| `high_quality_low_risk` | Quality score + inverted risk score |
| `growth_at_reasonable_price` | PEG < 1.5, strong growth |
| `multi_factor_leaders` | Top quintile in 3+ factor exposures |
| `factor_momentum` | Improving factor scores (day-over-day) |

### Level 4 — Institutional (4 scanners)

| Scanner | Logic |
|---------|-------|
| `fii_accumulation` | Consistent FII net buying |
| `dii_accumulation` | Consistent DII net buying |
| `ownership_shift` | Significant ownership changes |
| `smart_money_flow` | Combined FII + DII + insider flow |

### Level 5 — AI (3 scanners)

| Scanner | Logic |
|---------|-------|
| `breakout_probability` | Technical confluence % (MA+RSI+Volume+MACD) |
| `trend_reversal_probability` | Oversold reversal detection |
| `sector_rotation` | Capital flow by sector |

---

## Scoring & Ranking

### Score Weights (composite Quant Score)

| Score | Weight |
|-------|--------|
| Momentum Score | 20% |
| Quality Score | 20% |
| Value Score | 15% |
| Growth Score | 15% |
| Risk Score (inverted) | 15% |
| Institutional Score | 10% |
| Market Intelligence Score | 5% |

### Component Scores (0–100 each)

- **Quant Score** — Weighted composite of all sub-scores
- **Risk Score** — Beta, HV, Max Drawdown, VaR, CVaR, Downside Deviation (low = good)
- **Momentum Score** — RSI, MACD, ROC, ADX, Monthly Return
- **Quality Score** — ROE, D/E, Profit Margin, Current Ratio
- **Value Score** — P/E, P/B, EV/EBITDA, Dividend Yield
- **Growth Score** — Revenue Growth, Earnings Growth, PEG
- **Institutional Score** — FII/DII activity, MF/Inst holding
- **Smart Money Score** — Combined FII + DII + Insider signals
- **Trend Score** — Price vs SMA20/50/100/200, ADX, MACD
- **Market Intelligence Score** — Factor strength composite

### Rankings Engine

Cross-sectional percentile rankings computed per date per rank type (9 rank types). Stocks ranked within the universe on each score dimension.

---

## API Reference

### Health & Metrics

| Endpoint | File | Method | Description |
|----------|------|--------|-------------|
| `GET /health` | `main.py:188` | Public | Health check (`{"status": "ok"}`) |
| `GET /metrics` | `main.py:193` | Public | Prometheus metrics (openmetrics format) |
| `GET /` | `main.py:202` | Public | Dashboard HTML |
| `GET /sync` | `main.py:207` | Public | Sync status HTML |
| `GET /charts` | `main.py:212` | Public | Charts HTML |
| `GET /data` | `main.py:217` | Public | Data browser HTML |

### Market Data (`api/data_routes.py`)

| Endpoint | Description |
|----------|-------------|
| `GET /api/data/market-summary` | Aggregated F&O + cash market data |
| `GET /api/data/fii-derivatives-stats` | FII derivatives buy/sell |
| `GET /api/data/category-turnover-fo` | Category F&O turnover |
| `GET /api/data/category-turnover-cash` | Category cash turnover |
| `GET /api/data/participant-oi` | Participant OI |
| `GET /api/data/participant-volume` | Participant volume |
| `GET /api/data/summary` | FII/DII net F&O summary |

### Stocks (`api/stock_routes.py`)

| Endpoint | Description |
|----------|-------------|
| `GET /api/stocks/{symbol}` | Full stock profile (prices, info, financials, holders, analysis) |
| `GET /api/stocks/{symbol}/screener` | Screener data with AI analysis |
| `GET /api/stocks/{symbol}/summary` | Stock snapshot (compact) |
| `POST /api/stocks/{symbol}/refresh` | Force-refresh yfinance data |
| `GET /api/stocks/{symbol}/scores` | 10 proprietary scores (time series) |
| `GET /api/stocks/{symbol}/factors` | 8 factor exposures (time series) |
| `GET /api/stocks/{symbol}/metrics` | 50+ technical metrics (time series) |
| `GET /api/stocks/{symbol}/signals` | Generated buy/sell/neutral signals |
| `GET /api/stocks/{symbol}/ranks` | Cross-sectional percentile rankings |
| `GET /api/stocks/{symbol}/market-intelligence` | Smart money + institutional scores |

### Securities (`api/securities_routes.py`)

| Endpoint | Description |
|----------|-------------|
| `GET /api/securities` | All NSE EQ securities (paginated) |
| `GET /api/securities/search` | Symbol/name search |

### Scanners (`api/quant_routes.py`)

| Endpoint | Description |
|----------|-------------|
| `GET /api/scanners` | List all 22 scanners with metadata |
| `GET /api/scanners/{name}` | Latest scanner results (enriched) |
| `POST /api/scanners/run` | Trigger scanner run (`?scanner_name=&level=`) |

### Top Lists (`api/quant_routes.py`)

| Endpoint | Description |
|----------|-------------|
| `GET /api/top-quant` | Top stocks by quant score |
| `GET /api/top-momentum` | Top stocks by momentum score |
| `GET /api/top-quality` | Top stocks by quality score |
| `GET /api/top-growth` | Top stocks by growth score |
| `GET /api/top-value` | Top stocks by value score |
| `GET /api/top-smart-money` | Top stocks by smart money score |

### Market Intelligence (`api/quant_routes.py`)

| Endpoint | Description |
|----------|-------------|
| `GET /api/market-intelligence` | Daily market breadth + regime data |
| `POST /api/quant/backfill` | Trigger quant backfill (`?start_date=&end_date=`) |

### IPO (`api/ipo_routes.py`)

| Endpoint | Description |
|----------|-------------|
| `GET /api/ipo/listings` | IPO listings |
| `GET /api/ipo/details/{id}` | IPO details |

### Mutual Funds (`api/mutual_fund_routes.py`)

| Endpoint | Description |
|----------|-------------|
| `GET /api/mutual-funds/schemes` | MF scheme list (filterable) |
| `GET /api/mutual-funds/nav/{code}` | NAV history for scheme |

### News (`api/news_routes.py`)

| Endpoint | Description |
|----------|-------------|
| `GET /api/news/summary` | AI news summary |

### Comparison (`api/comparison_routes.py`)

| Endpoint | Description |
|----------|-------------|
| `GET /api/compare/{symbols}` | Compare multiple stocks |

### Job Tracking (`api/job_routes.py`)

| Endpoint | Description |
|----------|-------------|
| `GET /api/jobs/status` | All services with latest run, next scheduled run, health |
| `GET /api/jobs/summary` | Aggregated dashboard stats |
| `GET /api/jobs/runs` | Filterable run history (`?service_name=&limit=&offset=&status=`) |

### Sync Control (`api/routes.py`)

| Endpoint | Description |
|----------|-------------|
| `GET /api/status` | Sync job status |
| `POST /api/sync/trigger` | Trigger sync |

### Admin (`api/admin_routes.py`)

| Endpoint | Description |
|----------|-------------|
| `POST /api/admin/auth` | Admin authentication (returns JWT) |
| `GET /api/admin/services` | List all registered services |
| `GET /api/admin/services/runs` | All service runs |
| `POST /api/v1/admin/services/runs` | Report run start |
| `PATCH /api/v1/admin/services/runs/{id}` | Report run completion |
| `POST /api/v1/admin/tables` | Report table metadata |

### Entity Resolution (`api/entity_routes.py`)

| Endpoint | Description |
|----------|-------------|
| `POST /api/entities/resolve` | Resolve entities |
| `GET /api/entities/public/resolved` | Public resolved entities |

### Upstox Data (`api/upstox_data_routes.py`)

| Endpoint | Description |
|----------|-------------|
| `GET /api/upstox/options` | Option chain data |
| `GET /api/upstox/fii-dii` | FII/DII data from Upstox |
| `GET /api/upstox/open-interest` | OI data from Upstox |
| `GET /api/upstox/change-in-oi` | Change in OI data |

---

## Scheduler & Jobs

Managed in `api/scheduler.py` via APScheduler `BackgroundScheduler`. All jobs tracked through `JobTracker` (centralized run recording, metrics emission, admin API notification).

### Cron Jobs

| Job ID (service_name) | Schedule (IST) | Source | Description |
|-----------------------|----------------|--------|-------------|
| `daily_market_sync` | `18:00` daily | nselib | FII derivatives stats, category turnover (FO + cash), participant OI + volume |
| `daily_bulk_price_sync` | `18:00` daily | yfinance | Price history for 2100+ EQ symbols (3 parallel workers) |
| `upstox_data_sync` | `15:31` daily | Upstox | Smartlists (options/futures/MTF), FII/DII, OI, change in OI |
| `upstox_data_sync_post` | `18:00` daily | Upstox | Post-market re-sync of smartlists + FII/DII/OI |
| `upstox_data_sync_intraday` | `10:00` Mon–Fri | Upstox | Morning checkpoint sync |
| `upstox_ipo_sync` | `09:00` daily | Upstox | IPO listings and details |
| `mutual_fund_nav_sync` | `00:00` daily | AMFI | NAV update from NAVAll.txt |
| `news_pre_market` | `09:00` Mon–Fri | OpenRouter | Pre-market AI news summary |
| `news_mid_market` | `12:00` Mon–Fri | OpenRouter | Mid-market AI news summary |
| `news_post_market` | `16:00` Mon–Fri | OpenRouter | Post-market AI news summary |

### Interval Jobs

| Job ID | Interval | Source | Description |
|--------|----------|--------|-------------|
| `upstox_options_sync` | Every 5 minutes | Upstox | Option contracts + chain snapshots |

### Idempotency

- **nselib collectors**: `SyncStatus` table tracks `(collector_name, last_sync_date, status)` — skipped if already synced successfully
- **yfinance**: Per-ticker upsert on `(ticker, date)` — safe to re-run
- **Upstox**: Upsert on natural keys
- **News**: Unique constraint on `(report_date, summary_type)`

---

## Celery Task Queue

Broker: `redis://localhost:6379/1` · Backend: `redis://localhost:6379/1`

### Celery Beat Schedule

| Task | Interval | Description |
|------|----------|-------------|
| `tasks.backfill_tasks.backfill_latest_metrics` | 3600s (1h) | Compute metrics/factors/scores/rankings for latest date |
| `tasks.backfill_tasks.run_all_scanners` | 7200s (2h) | Run all 22 scanners for latest date |
| `tasks.backfill_tasks.compute_daily_rankings` | 10800s (3h) | Recompute all cross-sectional rankings |

### Task Definitions (`tasks/backfill_tasks.py`, `tasks/seo_tasks.py`)

| Task | Time Limit | Description |
|------|-----------|-------------|
| `backfill_latest_metrics` | 300s soft, 600s hard | Compute quant warehouse for latest date across all tickers |
| `backfill_date_range(start, end)` | 600s soft | Backfill date range across all tickers |
| `backfill_all_history` | — | Full historical backfill (chunked by ticker batch) |
| `compute_daily_rankings` | 300s soft | Cross-sectional percentile rankings |
| `run_all_scanners` | 300s soft | All 22 scanners on latest score date |
| `generate_all_seo_pages` | — | SEO pages for all tickers (parallel group tasks) |
| `generate_screener_seo_pages` | — | Screener SEO pages |

Celery config: `task_acks_late=True`, `worker_prefetch_multiplier=1`, `task_track_started=True`, `result_expires=86400`.

### Backfill Quant CLI

`backfill_quant.py` can be run directly for ad-hoc backfill:

```bash
python backfill_quant.py                          # Full backfill (Nifty 50 first, then all EQ)
python backfill_quant.py --nifty-only              # Nifty 50 only
python backfill_quant.py --start-date 2024-01-01   # Custom start date
python backfill_quant.py --max-years 3              # Last 3 years
python backfill_quant.py --ticker RELIANCE.NS       # Single ticker
python backfill_quant.py --force                    # Recompute existing
python backfill_quant.py --skip-rankings            # Skip ranking phase
python backfill_quant.py --skip-scanners            # Skip scanner phase
```

Phases: 1. Nifty 50 metrics/factors/scores → 2. All EQ metrics/factors/scores → 3. Cross-sectional rankings (9 types) → 4. Scanners (last 5 score dates).

---

## Cache Layer

File: `cache.py`

```python
from cache import cache_service

data = cache_service.get_or_set(
    "scores:ticker:30",
    lambda: fetch_scores(),
    ttl=timedelta(hours=1)
)
```

| Feature | Behavior |
|---------|----------|
| **Default TTL** | 1 hour |
| **Backend** | Redis 7 (decode_responses=True) |
| **Fallback** | `NullRedis` — no-op when Redis unavailable (graceful degradation) |
| **Serialization** | JSON (`json.dumps` with `default=str` for non-serializable types) |
| **Invalidation** | Pattern-based via `invalidate_pattern("prefix:*")` |
| **Error handling** | All cache misses log at DEBUG level; never raise |

### Invalidation Triggers
- New backfill completion
- Scanner run completion
- SEO generation
- Manual refresh (`POST /api/stocks/{symbol}/refresh`)

---

## Monitoring & Observability

### Prometheus Metrics (`monitoring.py`)

Served at `GET /metrics` on port 9100 (and via `/metrics` FastAPI endpoint).

| Metric | Type | Labels | Description |
|--------|------|--------|-------------|
| `sync_jobs_total` | Counter | `service`, `status` | Total sync jobs executed |
| `sync_failures_total` | Counter | `service`, `error_type` | Sync job failures |
| `sync_duration_seconds` | Histogram | `service` | Buckets: 1,5,10,30,60,120,300,600,1800,3600 |
| `records_processed_total` | Counter | `service`, `table` | Records processed |
| `articles_processed_total` | Counter | `service` | News articles processed |
| `broker_api_calls_total` | Counter | `api`, `status` | Broker (Upstox) API calls |
| `broker_api_errors_total` | Counter | `api`, `error_type` | Broker API errors |
| `queue_depth` | Gauge | `queue` | Current queue depth |
| `backfill_remaining` | Gauge | `service` | Remaining backfill items |
| `entity_resolution_time_seconds` | Histogram | `entity_type` | Entity resolution duration |
| `news_ingestion_rate` | Gauge | `source` | Articles/minute ingestion rate |
| `options_chain_updates` | Counter | `status` | Option chain updates |
| `table_row_count` | Gauge | `table` | Database table row counts |
| `table_last_updated_seconds` | Gauge | `table` | Seconds since last table update |

### Logging

- **Structured JSON stdout** — `JsonStdoutLogger` writes `{"timestamp", "level", "logger", "service", "environment", "message", ...}` to stdout
- **`StructuredLogHandler`** — Python logging handler replaces default formatter, enriches with `extra_data` dict
- **Loki** — Grafana agent picks up structured JSON from stdout (no agent config in this repo)
- **Grafana Cloud** — Loki push endpoint at `https://logs-prod-us-east-0.grafana.net/loki/api/v1/push` (configurable via `LOKI_URL`, `LOKI_TOKEN`)

### OpenTelemetry

OTLP HTTP exporter configured via `setup_opentelemetry()`:

- **Service name:** `market_data_sync`, namespace: `arinedge`
- **Endpoint:** `OTLP_ENDPOINT` + `OTLP_HEADERS` (Basic auth)
- **Grafana Cloud OTLP gateway** (default)
- Graceful degradation: silently skips if packages not installed

### Health Endpoints

| Endpoint | Purpose |
|----------|---------|
| `GET /health` | Container health check (returns `{"status": "ok"}`) |
| `GET /metrics` | Prometheus scrape target |
| `GET /api/jobs/status` | Service health per registered service (healthy/running/failing/pending) |

### Admin API Integration

Optional external admin service at `ADMIN_API_URL`. Reports run start/complete and table metadata via REST:

- `POST /api/v1/admin/services/runs` — Run start notification
- `PATCH /api/v1/admin/services/runs/{id}` — Run completion status
- `POST /api/v1/admin/tables` — Table metadata (row count, size, last updated)

Fires and forgets (5s timeout); failures logged at DEBUG only.

### Grafana Dashboard

File: `docs/grafana-dashboard.json` — Pre-built dashboard for Grafana Cloud. Includes panels for:
- Sync job success/failure rates
- Job duration histograms
- Records processed per service
- Table row counts and freshness
- Backfill progress
- Broker API call rates

Monitoring setup guide: `docs/monitoring-setup.md`

---

## Security Considerations

### ⚠️ Known Issues (Discovered During Audit)

1. **Hardcoded API keys in source code:**
   - `sync/llm_service.py:13` — OpenRouter API key hardcoded as string literal
   - `sync/news_service.py:33` — OpenRouter API key hardcoded as string literal
   - **Impact**: Keys visible in source control; rotate immediately and move to env vars

2. **Hardcoded credentials in deploy.sh:**
   - `deploy.sh:5` — Server password `arinedge` in plaintext
   - `deploy.sh:6` — Root user
   - `deploy.sh:56` — Loki token in base-encoded format embedded in script
   - **Impact**: Full server access if script is exposed; move to `.env` or secrets manager

3. **Admin authentication:**
   - `api/admin_routes.py` — JWT returned on `POST /api/admin/auth` but some admin endpoints may lack proper validation
   - **Impact**: Potential unauthorized access to admin functionality

4. **CORS policy:**
   - `main.py:162-167` — `allow_origins=settings.allowed_origins` (configurable via `ALLOWED_ORIGINS` env var)
   - Default: `https://arinedge.com, https://www.arinedge.com, https://admin.arinedge.com, http://localhost:4200`

5. **Logging:**
   - Structured logs go to stdout; ensure log aggregation (Loki/Grafana) restricts access
   - No sensitive data masking in current log configuration

### Best Practices

- Run all secrets through environment variables (`.env` file supported via `python-dotenv`)
- Redis has no auth configured by default; add `REDIS_PASSWORD` in production
- API rate limiting only on Upstox (400 req/min); no global rate limiter on FastAPI

---

## Deployment

### Multi-Container (Full Stack)

```bash
docker-compose up -d
```

Deploys 4 containers: `arinedge-api`, `arinedge-celery-worker`, `arinedge-celery-beat`, `arinedge-redis`. Uses `.env` for configuration.

### Single Container (Legacy)

```bash
bash deploy.sh
```

**Warning:** `deploy.sh` contains hardcoded credentials (see [Security](#security-considerations)). Prefer docker-compose for production.

### Dockerfile

```dockerfile
FROM python:3.13-slim
# Install gcc for psycopg2 / numpy
RUN apt-get update && apt-get install -y --no-install-recommends gcc
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
EXPOSE 8003 9100
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8003"]
```

### Environment File (`.env`)

Minimal required `.env`:

```env
DATABASE_URL=postgresql://user:pass@host:5432/dbname
REDIS_URL=redis://redis:6379/0
CELERY_BROKER_URL=redis://redis:6379/1
CELERY_RESULT_BACKEND=redis://redis:6379/1
LOKI_URL=https://logs-prod-us-east-0.grafana.net/loki/api/v1/push
LOKI_TOKEN=glc_xxx
OTLP_ENDPOINT=https://otlp-gateway-prod-us-east-0.grafana.net/otlp
OTLP_HEADERS=Authorization=Basic%20xxx
ADMIN_API_URL=https://admin.arinedge.com
ENVIRONMENT=production
```

---

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | `postgresql://arinedge:Arinedge2026@156.67.27.164:5432/arinedge_db` | PostgreSQL connection string |
| `SYNC_TIME` | `18:00` | Primary sync time (HH:MM) |
| `SYNC_TIMEZONE` | `Asia/Kolkata` | Timezone for all cron schedules |
| `MARKET_DAYS_CSV` | `support_files/market_days.csv` | Market days CSV path |
| `BACKFILL_START_YEAR` | `2015` | Earliest year for historical backfill |
| `LOG_LEVEL` | `INFO` | Python log level |
| `METRICS_PORT` | `9100` | Prometheus metrics HTTP server port |
| `LOKI_URL` | `https://logs-prod-us-east-0.grafana.net/loki/api/v1/push` | Grafana Loki push endpoint |
| `LOKI_TOKEN` | `""` | Grafana Loki auth token |
| `OTLP_ENDPOINT` | `https://otlp-gateway-prod-us-east-0.grafana.net/otlp` | OpenTelemetry OTLP HTTP endpoint |
| `OTLP_HEADERS` | `""` | OTLP HTTP headers (comma-separated key=value pairs) |
| `ADMIN_API_URL` | `""` | Admin API base URL for run notifications |
| `ENVIRONMENT` | `production` | Deployment environment label |
| `UPSTOX_API_BASE` | `https://api.upstox.com` | Upstox API base URL |
| `UPSTOX_CLIENT_ID` | `""` | Upstox OAuth client ID |
| `UPSTOX_CLIENT_SECRET` | `""` | Upstox OAuth client secret |
| `UPSTOX_REDIRECT_URI` | `""` | Upstox OAuth redirect URI |
| `UPSTOX_AUTH_CODE` | `""` | Upstox OAuth authorization code |
| `UPSTOX_RATE_LIMIT_PER_MIN` | `400` | Upstox API rate limit (requests/min) |
| `UPSTOX_SYNC_TIME` | `15:31` | Upstox data sync time (HH:MM) |
| `REDIS_URL` | `redis://localhost:6379/0` | Redis connection for cache |
| `CELERY_BROKER_URL` | `redis://localhost:6379/1` | Redis DB 1 for Celery broker |
| `CELERY_RESULT_BACKEND` | `redis://localhost:6379/1` | Redis DB 1 for Celery result backend |
| `QUANT_ENABLED` | `true` | Enable Quant Warehouse engine |
| `SEO_OUTPUT_DIR` | `seo_output` | SEO page output directory |
| `SCANNER_TOP_N` | `50` | Default scanner result limit |
| `ALLOWED_ORIGINS` | `https://arinedge.com,...` | CORS allowed origins (comma-separated) |

---

## Development Setup

### Prerequisites

- Python 3.13+
- PostgreSQL (local or remote)
- Redis 7+ (local or remote)
- Upstox API credentials (for Upstox sync)

### Local Setup

```bash
# Clone and enter directory

# Create virtual environment
python -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Set up environment
cp .env.example .env  # create from example

# Run
uvicorn main:app --reload --port 8003

# Celery worker (separate terminal)
celery -A tasks.celery_app worker --loglevel=info --concurrency=4

# Celery beat (separate terminal)
celery -A tasks.celery_app beat --loglevel=info
```

### Dependencies (`requirements.txt`)

| Package | Version | Purpose |
|---------|---------|---------|
| `fastapi` | 0.115.* | Web framework |
| `uvicorn[standard]` | 0.34.* | ASGI server |
| `sqlalchemy` | 2.0.* | ORM |
| `psycopg2-binary` | 2.9.* | PostgreSQL driver |
| `apscheduler` | 3.11.* | In-process job scheduler |
| `jinja2` | 3.1.* | HTML templating |
| `pandas` | 2.2.* | DataFrame operations |
| `python-dateutil` | 2.9.* | Date utilities |
| `python-dotenv` | 1.1.* | .env file loading |
| `nselib` | 2.5.* | NSE data access library |
| `xlrd` | 2.0.* | Excel file parsing (nselib dep) |
| `lxml` | ≥5.0 | XML parsing (nselib dep) |
| `yfinance` | 0.2.* | Yahoo Finance data |
| `requests` | 2.32.* | HTTP client |
| `prometheus-client` | 0.21.* | Prometheus metrics |
| `opentelemetry-sdk` | 1.30.* | OpenTelemetry SDK |
| `opentelemetry-exporter-otlp-proto-http` | 1.30.* | OTLP HTTP exporter |
| `celery` | 5.4.* | Distributed task queue |
| `redis` | 5.2.* | Redis client |

---

## Operations Runbook

### Common Commands

```bash
# Check service health
curl http://localhost:8003/health

# View Prometheus metrics
curl http://localhost:8003/metrics

# View job status
curl http://localhost:8003/api/jobs/status

# Trigger nselib sync
curl -X POST http://localhost:8003/api/sync/trigger

# Trigger quant backfill
curl -X POST "http://localhost:8003/api/quant/backfill?start_date=2025-01-01&end_date=2025-06-01"

# Run backfill_quant.py
python backfill_quant.py --ticker RELIANCE.NS

# View scheduler jobs (via APScheduler API in JobTracker)
# Check /api/jobs/status for next_run_time
```

### Debugging

```bash
# Check Redis connectivity
redis-cli ping

# Check Celery worker status
celery -A tasks.celery_app status

# Inspect Celery queue
celery -A tasks.celery_app inspect active
celery -A tasks.celery_app inspect scheduled

# Check APScheduler jobs (via code)
# from api.scheduler import scheduler
# scheduler.print_jobs()

# Tail structured logs
docker logs -f arinedge-api | jq .
```

### Common Failure Modes

| Symptom | Likely Cause | Check |
|---------|-------------|-------|
| SyncStatus shows "failed" | nselib file not available for date | Check if date is market day |
| yfinance empty prices | Ticker delisted or symbol changed | Verify `stock_info` has data |
| Upstox sync failing | Token expired or rate limited | Check `UPSTOX_AUTH_CODE` validity |
| Cache returning stale data | Redis running but old TTL | `redis-cli KEYS "pattern:*"` |
| Celery tasks not executing | Beat not running or Redis down | `celery -A tasks.celery_app beat --loglevel=debug` |
| Container OOM | Thread pool + Celery worker memory | Monitor with `docker stats`; adjust concurrency |

### Data Sources with Declining Coverage

- **yfinance**: 2100+ EQ symbols tracked but some may become stale (delisted, renamed). Monitor `stock_info` population.
- **nselib**: Depends on NSE bhavcopy availability (typically 18:00–20:00 IST). No data on holidays/weekends.
- **Upstox**: Token-based auth requires periodic refresh. The OAuth flow uses a pre-obtained `auth_code`; if the token expires, all Upstox syncs fail silently.

### Resource Requirements

- **CPU**: Moderate (pandas operations, LLM calls are I/O bound)
- **Memory**: 500MB–1GB baseline; peaks during yfinance bulk sync (pandas DataFrames for 2100 tickers)
- **Disk**: SEO output directory grows with 50k+ pages; mount as external volume
- **Database**: PostgreSQL with sufficient storage for 10M+ rows per quant table. Index recommendations:
  - `(date, ticker)` on all quant warehouse tables
  - `(rank_type, date, rank)` on daily_stock_rankings
  - `(date, scanner_name, rank)` on scanner_results

---

## Changelog

### 2025-06-09 — Job Tracking Hub

- **JobTracker**: Centralized class wrapping all job execution with consistent `ServiceRun` tracking (status, duration, records, errors)
- **Next-Run Visibility**: APScheduler integration shows next scheduled run per job
- **Unified API**: `/api/jobs/status`, `/api/jobs/runs`, `/api/jobs/summary`
- **Universal Coverage**: Scheduler jobs, background threads, backfills, manual triggers all route through `JobTracker`
- **Dashboard Status**: Computed health states (healthy, running, failing, pending)

### 2025-06-10 — Quant Warehouse v1.0

- **Quant Engine**: 50+ technical metrics (returns, volatility, momentum, trend, volume, support/resistance)
- **Factor Model**: 8 factor exposures (value, quality, growth, momentum, volatility, liquidity, sentiment, ownership)
- **Scoring Engine**: 10 proprietary 0–100 scores with weighted composite Quant Score
- **Ranking Engine**: Cross-sectional percentile rankings
- **Scanner Framework**: 22 dynamic scanners across 5 levels
- **Market Intelligence**: Daily breadth, advance/decline, factor strength, regime
- **SEO Engine**: 50k+ structured pages with Schema.org + FAQ
- **Cache Layer**: Redis, 1h TTL, pattern invalidation
- **Task Queue**: Celery 5.4 + Beat for backfill/scanning/SEO
- **New APIs**: 16 new endpoints
- **Docker Compose**: Multi-container with Redis, worker, beat
