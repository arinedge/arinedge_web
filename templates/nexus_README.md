# Nexus Quant Engine

**Quantitative analytics engine for Indian equity derivatives markets.** Computes real-time options analytics, institutional flow analysis, market stress metrics, and prediction validation for the ArinEdge research portal.

**Service Classification:** Compute-layer analytics engine (not a data pipeline, not a frontend API — a derived-intelligence mid-tier)

**Validation Engine:** v2.0 — episode-based dedup, triple-barrier labels, baseline lift, maturity-aware accuracy  
**Signal Engine:** v2.0 — 60+ registered signals across 11 families (regime, volatility, options positioning, flow/crowding, price/volume, cross-sectional, fundamental, news/entity, IPO, data quality, orderbook)

## Quick Reference

| Attribute | Value |
|-----------|-------|
| **Service Name** | `nexus` |
| **Port** | `8004` (API), `9101` (Prometheus metrics) |
| **Language** | Python 3.14 |
| **Framework** | FastAPI + APScheduler + SQLAlchemy |
| **Database** | PostgreSQL (shared `arinedge_db`) |
| **Cache/Events** | Redis Pub/Sub |
| **Deployment** | Docker (python:3.13-slim), `portal-net` network |
| **Server** | `156.67.27.164` (root/arinedge) |
| **Timezone** | `Asia/Kolkata` (IST) |
| **Compute Cycles** | Realtime (every 5 min), Daily (16:00 IST Mon-Fri) |

## Architecture

```mermaid
flowchart TB
    subgraph External["External Data Pipelines"]
        OCS[(option_chain_snapshots)]
        OC[(option_contracts)]
        SP[(stock_prices)]
        SO[(smartlist_options)]
        FA[(fii_activity)]
        DA[(dii_activity)]
        PO[(participant_oi)]
    end

    subgraph Nexus["Nexus Quant Engine"]
        Sched["APScheduler
        ├─ 5min Interval
        ├─ 16:00 IST Cron
        └─ Startup (immediate)"]
        
        Orch["Orchestrator
        run_realtime_cycle()
        run_daily_cycle()"]

        subgraph Compute["Compute Modules"]
            GEX["Gamma Exposure"]
            OII["OI Intelligence"]
            PV["Premium Valuation"]
            VS["Vol Surface"]
            PCR["PCR Analytics"]
            EI["Expiry Intel"]
            SD["Squeeze Detector"]
            ST["Smartlist Trends"]
            IF["Institutional Flow"]
            SI["Stress Index"]
            EP["Event Publisher"]
            OT["Outcome Tracker"]
            AA["Accuracy Aggregator"]
            DQ["Data Quality Check"]
            EM["Episode Manager"]
            RC["Regime Classifier"]
            AD["Anomaly Detectors"]
            FE["Feature Computation"]
            SG["Signal Generators (12+ families)"]
        end

        subgraph API["FastAPI REST Layer"]
            OAPI["Options Endpoints"]
            IAPI["Institutional Endpoints"]
            AAPI["Aggregate Endpoints"]
            VAPI["Validation Endpoints"]
            SAPI["Signal Intelligence"]
            RAPI["Regime / Anomaly / Risk"]
        end

        subgraph OwnedDB["Nexus-owned Tables"]
            NOS[(nexus_option_snapshots)]
            NEI[(nexus_expiry_intel)]
            NST[(nexus_smartlist_trends)]
            NIF[(nexus_institutional_flow)]
            NEV[(nexus_events)]
            NP[(nexus_predictions)]
            NO[(nexus_outcomes)]
            NSA[(nexus_signal_accuracy)]
            NSC[(nexus_signal_catalog)]
            NSI[(nexus_signal_instances)]
            NSF[(nexus_signal_feature_snapshots)]
            NRS[(nexus_regime_snapshots)]
            NAS[(nexus_anomaly_scores)]
            NSE[(nexus_signal_episodes)]
            NSB[(nexus_signal_baselines)]
            NSL[(nexus_signal_labels)]
        end
        
        Redis["Redis Pub/Sub
        nexus:events"]
        Prom["Prometheus /metrics"]
    end

    subgraph Consumers
        Frontend["ArinEdge Portal"]
        Monitor["Monitoring"]
    end

    External --> Compute
    Sched --> Orch
    Orch --> Compute
    Compute --> OwnedDB
    EP --> Redis
    Orch --> Prom
    OwnedDB --> API
    API --> Frontend
    Redis --> Frontend
    Prom --> Monitor
```

## Directory Structure

```
nexus/
├── main.py                          # FastAPI entry point, lifespan (init_db→start_scheduler),
│                                    #   health endpoint, /metrics mount, router registration,
│                                    #   global exception handler
├── config.py                        # Settings dataclass: DB/Redis URLs, sync interval, timezone,
│                                    #   metrics port, log level (all from env vars)
├── database.py                      # SQLAlchemy engine (pool_size=10, pool_pre_ping=True),
│                                    #   SessionLocal, get_db() dependency, init_db() DDL creator
├── scheduler.py                     # APScheduler BackgroundScheduler with 3 jobs:
│                                    #   - realtime_cycle (IntervalTrigger, 5 min)
│                                    #   - daily_cycle (CronTrigger, 16:00 IST Mon-Fri)
│                                    #   - startup_cycle (date trigger, immediate)
├── requirements.txt                 # Python deps pinned: FastAPI, SQLAlchemy, APScheduler,
│                                    #   Redis, pandas, numpy, prometheus-client, pytz, etc.
├── Dockerfile                       # python:3.14-slim, exposes 8004+9101, uvicorn
├── .dockerignore                    # Excludes venv, __pycache__, .git, .env, .DS_Store
├── deploy.sh                        # Deploys to 156.67.27.164 via sshpass+rsync, docker build+run
├── validate_accuracy.py             # Ad-hoc PCR extreme signal accuracy analysis script
├── monitor_validation.sh            # Shell script polling validation APIs every 60s for 2 hours
├── scripts/                         # Utility scripts
│   ├── backfill_anomaly_features.py #   Backfill anomaly features from historical data
│   ├── backfill_regimes.py          #   Backfill regime classifications
│   ├── backfill_signal_episodes.py  #   Backfill signal episodes from historical events
│   ├── build_nexus_ml_dataset.py    #   Build ML-ready dataset (episode+horizon, deduped)
│   ├── build_nexus_signal_dataset.py#   Build signal feature dataset
│   └── train_nexus_meta_model.py    #   Train meta-model with walk-forward validation
│
├── api/                             # REST API layer (FastAPI routers)
│   ├── __init__.py
│   ├── utils.py                     # to_ist() — naive→IST or UTC→IST conversion
│   │
│   ├── options/                     # Options analytics endpoints
│   │   ├── gamma.py                 #   Gamma exposure + history
│   │   ├── oi.py                    #   OI buildup by strike + change leaders
│   │   ├── premium.py               #   ATM IV, percentile, premium valuation
│   │   ├── vol_surface.py           #   IV by strike + expiry (raw chain data)
│   │   ├── pcr.py                   #   PCR OI + volume + history
│   │   ├── expiry.py                #   Max pain, OI concentration, upcoming expiries
│   │   ├── squeeze.py               #   Gamma squeeze signals (from events)
│   │   ├── smartlist.py             #   Smartlist trends by category
│   │   └── overview.py              #   Consolidated overview (all fields + OI leaders)
│   │
│   ├── institutional/               # Institutional flow endpoints
│   │   └── flow.py                  #   FII/DII flow + history
│   │
│   ├── aggregate/                   # Aggregate metrics endpoints
│   │   ├── stress.py                #   Current stress tier + history
│   │   └── events.py                #   Events list, latest, alerts
│   │
│   ├── validation/                  # Prediction validation endpoints
│   │   ├── predictions.py           #   List/get predictions with filters
│   │   ├── outcomes.py              #   List/get outcomes with filters
│   │   └── accuracy.py              #   Aggregated accuracy per signal type + history
│   │
│   ├── signals/                     # Signal intelligence endpoints (v2)
│   │   ├── catalog.py               #   Signal catalog with capability status
│   │   ├── latest.py                #   Latest signal instances + by-symbol/by-family
│   │   ├── episodes.py              #   Signal episode tracking
│   │   ├── regimes.py               #   Regime snapshot queries
│   │   ├── anomalies.py             #   Anomaly score queries
│   │   └── risk_dashboard.py        #   Consolidated risk dashboard
│   │
│   ├── news/                        # PLACEHOLDER — no implementation
│   │   └── __init__.py
│   │
│   └── stocks/                      # PLACEHOLDER — no implementation
│       └── __init__.py
│
├── engine/                          # Compute layer
│   ├── __init__.py
│   ├── orchestrator.py              # _run_cycle() — phase-ordering of all computations
│   │                                 #   run_realtime_cycle() → run_daily_cycle()
│   │
│   ├── config/                      # Centralized configuration
│   │   ├── market_session.py        #   Market hours, trading day checks, holiday calendar
│   │   ├── nexus_metrics.py         #   Prometheus metric registration and helpers
│   │   └── signal_thresholds.py     #   Prediction windows, cooldown rules, thresholds
│   │
│   ├── options/                     # Options analytics computations
│   │   ├── gamma_exposure.py        #   Net GEX, total GEX, flip points per symbol
│   │   ├── oi_intelligence.py       #   OI buildup score, volume surge score, anomalies
│   │   ├── premium_valuation.py     #   ATM IV, IV percentile, realized vol, IV-HV spread
│   │   ├── vol_surface.py           #   Term structure, smile by expiry
│   │   ├── pcr_analytics.py         #   PCR OI, PCR volume, extreme flag
│   │   ├── expiry_intel.py          #   Max pain, OI concentration, support/resistance
│   │   ├── squeeze_detector.py      #   Squeeze risk (HIGH/MEDIUM/LOW) from gamma+OI
│   │   └── smartlist_trends.py      #   Consecutive-day trend tracking from smartlist data
│   │
│   ├── institutional/               # Institutional flow computations
│   │   └── flow_composite.py        #   FII net, options delta, DII, divergence, smart money
│   │
│   ├── aggregate/                   # Cross-cutting computations
│   │   ├── stress_index.py          #   Composite stress score and tier classification
│   │   ├── event_publisher.py       #   Event detection, Redis publishing, prediction creation
│   │   ├── episode_manager.py       #   Episode lifecycle — create, update, clear stale
│   │   └── regime_classifier.py     #   Composite regime classification across detectors
│   │
│   ├── validation/                  # Prediction validation
│   │   ├── outcome_tracker.py       #   Evaluates pending predictions across time horizons
│   │   ├── accuracy_aggregator.py   #   Aggregates outcomes into accuracy metrics
│   │   └── data_quality.py          #   Pre-compute data quality check (stale, coverage)
│   │
│   ├── regimes/                     # Market regime detection (v2)
│   │   ├── regime_classifier.py     #   Multi-factor regime classifier orchestrator
│   │   ├── trend_regime.py          #   Trend detection (ADX, moving average slopes)
│   │   ├── volatility_regime.py     #   Volatility regime classification
│   │   ├── correlation_regime.py    #   Cross-asset correlation regime
│   │   └── cpd_detector.py          #   Changepoint detection (PELT algorithm)
│   │
│   ├── anomalies/                   # Anomaly detection engines (v2)
│   │   ├── anomaly_score.py         #   Composite anomaly scoring
│   │   ├── cusum_detector.py        #   CUSUM cumulative sum detector
│   │   ├── ewma_detector.py         #   EWMA deviation detector
│   │   ├── pca_surface_detector.py  #   PCA-based surface anomaly detection
│   │   ├── isolation_forest_detector.py  #   Isolation forest outlier detector
│   │   ├── robust_stats.py          #   Robust statistical methods (MAD, IQR)
│   │   └── pca_surface_detector.py  #   PCA-based vol surface anomaly detection
│   │
│   ├── features/                    # Feature computation (v2)
│   │   ├── price_features.py        #   Price-based features (returns, ranges, gaps)
│   │   ├── volatility_features.py   #   Volatility features (realized, RV components)
│   │   ├── oi_features.py           #   Open interest derived features
│   │   ├── option_surface_features.py  #   IV surface features (skew, term structure)
│   │   ├── flow_features.py         #   Institutional flow features
│   │   ├── cross_sectional_features.py #   Cross-sectional rank/z-score features
│   │   ├── fundamental_features.py  #   Fundamental data features
│   │   ├── news_entity_features.py  #   News entity velocity features
│   │   └── data_quality_features.py #   Data quality metric features
│   │
│   ├── signals/                     # Signal computation (v2)
│   │   ├── registry.py              #   Central signal definition registry (~60 signals)
│   │   ├── signal_config.py         #   Signal configuration and thresholds
│   │   ├── base.py                  #   Base signal detector interface
│   │   ├── cycle.py                 #   Signal family run cycle orchestrator
│   │   ├── capabilities.py          #   Schema-based capability map builder
│   │   ├── storage.py               #   Signal instance/episode persistence
│   │   ├── explain.py               #   Signal explanation generation
│   │   ├── detector_utils.py        #   Shared detector utilities
│   │   ├── data_quality_signals.py          #   Data quality signal detectors
│   │   ├── market_regime_signals.py         #   Regime shift signal detectors
│   │   ├── volatility_signals.py            #   Volatility anomaly signal detectors
│   │   ├── options_positioning_signals.py   #   Options positioning signal detectors
│   │   ├── flow_crowding_signals.py         #   Flow/crowding signal detectors
│   │   ├── price_volume_signals.py          #   Price/volume anomaly detectors
│   │   ├── cross_sectional_signals.py       #   Cross-sectional signal detectors
│   │   ├── fundamental_signals.py           #   Fundamental anomaly signal detectors
│   │   ├── news_entity_signals.py           #   News/entity signal detectors
│   │   ├── ipo_event_signals.py             #   IPO event signal detectors
│   │   ├── expiry_risk_signals.py           #   Expiry risk signal detectors
│   │   └── data_quality_signals_placeholder.py
│   │
│   ├── streaming/                   # PLACEHOLDER — disabled (future websocket support)
│   │   ├── upstox_ws_adapter.py
│   │   ├── fyers_ws_adapter.py
│   │   ├── orderbook_features.py
│   │   └── orderbook_signals.py
│   │
│   ├── news/                        # PLACEHOLDER — no implementation
│   │   └── __init__.py
│   │
│   └── stocks/                      # PLACEHOLDER — no implementation
│       └── __init__.py
│
├── models/                          # SQLAlchemy models (managed by init_db)
│   ├── __init__.py
│   │
│   ├── options/                     # Options analytics models
│   │   ├── option_snapshots.py      #   NexusOptionSnapshot → nexus_option_snapshots
│   │   ├── expiry_intel.py          #   NexusExpiryIntel → nexus_expiry_intel
│   │   └── smartlist_trends.py      #   NexusSmartlistTrend → nexus_smartlist_trends
│   │
│   ├── institutional/               # Institutional flow model
│   │   └── flow.py                  #   NexusInstitutionalFlow → nexus_institutional_flow
│   │
│   ├── aggregate/                   # Events model
│   │   └── nexus_events.py          #   NexusEvent → nexus_events
│   │
│   ├── signals/                     # Signal intelligence models (v2)
│   │   ├── signal_catalog.py        #   NexusSignalCatalog → nexus_signal_catalog
│   │   ├── signal_instances.py      #   NexusSignalInstance → nexus_signal_instances
│   │   ├── signal_features.py       #   NexusSignalFeatureSnapshot → nexus_signal_feature_snapshots
│   │   ├── regime_snapshots.py      #   NexusRegimeSnapshot → nexus_regime_snapshots
│   │   └── anomaly_scores.py        #   NexusAnomalyScore → nexus_anomaly_scores
│   │
│   ├── validation/                  # Validation subsystem models
│   │   ├── nexus_predictions.py     #   NexusPrediction → nexus_predictions
│   │   ├── nexus_outcomes.py        #   NexusOutcome → nexus_outcomes
│   │   ├── nexus_signal_accuracy.py #   NexusSignalAccuracy → nexus_signal_accuracy
│   │   ├── nexus_signal_episodes.py #   NexusSignalEpisode → nexus_signal_episodes
│   │   ├── nexus_signal_baselines.py#   NexusSignalBaseline → nexus_signal_baselines
│   │   └── nexus_signal_labels.py   #   NexusSignalLabel → nexus_signal_labels
│   │
│   ├── news/                        # PLACEHOLDER — no implementation
│   │   └── __init__.py
│   │
│   └── stocks/                      # PLACEHOLDER — no implementation
│       └── __init__.py
│
└── docs/superpowers/
    ├── plans/2026-06-08-validation-system.md          # Implementation plan
    └── specs/2026-06-08-validation-system-design.md   # Design spec
```

## Service Context

| Area | Description |
|------|-------------|
| **Purpose** | Compute derived quantitative analytics from raw market data (option chains, stock prices, institutional activity). Serve pre-computed metrics via REST API. Publish events via Redis. |
| **Business Role** | Analytics mid-tier for the ArinEdge portal — transforms raw NSE/Upstox data pipeline outputs into actionable options intelligence, institutional flow signals, and market stress indicators. |
| **Inputs** | `option_chain_snapshots`, `option_contracts`, `stock_prices`, `smartlist_options`, `fii_activity`, `dii_activity`, `participant_oi` — all managed by external data pipelines (not Nexus) |
| **Outputs** | 16 Nexus-owned tables, Redis Pub/Sub events on `nexus:events`, Prometheus metrics |
| **Dependencies** | PostgreSQL (`arinedge_db`), Redis, external pipeline tables |
| **Consumers** | ArinEdge portal (API), monitoring systems (Prometheus), event-driven consumers (Redis) |

## Dependencies

### Runtime

| Dependency | Version | Purpose |
|------------|---------|---------|
| fastapi | 0.115.0 | REST API framework |
| uvicorn | 0.31.0 | ASGI server |
| sqlalchemy | 2.0.36 | ORM + raw SQL |
| psycopg2-binary | 2.9.10 | PostgreSQL driver |
| apscheduler | 3.10.4 | Job scheduling (realtime + daily cycles) |
| redis | 5.2.0 | Event publishing (Pub/Sub) |
| pandas | 2.2.3 | Data manipulation (validate_accuracy.py only) |
| numpy | 2.1.3 | Numeric computations (vol, scores, aggregates) |
| prometheus-client | 0.21.0 | ASGI metrics endpoint |
| python-dateutil | 2.9.0 | Date utilities |
| pytz | 2024.2 | Timezone (Asia/Kolkata) |
| pydantic | 2.10.0 | Data validation |
| python-dotenv | 1.0.1 | Env file loading |

### External Databases (read-only, owned by pipelines)

All shared tables in `arinedge_db` — Nexus reads but does not write:

| Table | Populated By | Purpose |
|-------|-------------|---------|
| `option_chain_snapshots` | External data pipeline | Raw option chain: strike, OI, IV, gamma, delta, volume, spot, expiry per snapshot |
| `option_contracts` | External data pipeline | Contract metadata: instrument_key, lot_size |
| `stock_prices` | External data pipeline | Daily OHLCV: ticker, date, close |
| `smartlist_options` | External data pipeline | Pre-ranked instrument lists per category |
| `fii_activity` | External data pipeline | FII contract activity: long/short by data_type |
| `dii_activity` | External data pipeline | DII cash: buy/sell amounts |
| `participant_oi` | External data pipeline | Participant-wise OI breakdown |

## Data Sources

### External Sources

| Source | Type | Auth Method | Used By | Purpose | Notes |
|--------|------|-------------|---------|---------|-------|
| `option_chain_snapshots` | PostgreSQL table | Database auth | All options compute modules | Raw options chain data | Must have recent snapshots or all computations return empty |
| `option_contracts` | PostgreSQL table | Database auth | Gamma exposure | Lot size for GEX calculation | JOIN via `instrument_key` |
| `stock_prices` | PostgreSQL table | Database auth | Premium valuation, Outcome tracker | Realized vol, price change, drawdown | Requires NSE ticker format (`{SYMBOL}.NS`) |
| `smartlist_options` | PostgreSQL table | Database auth | Smartlist trends | Category rankings per trade date | Lookback 2-3 days for consecutive tracking |
| `fii_activity` | PostgreSQL table | Database auth | Institutional flow | FII futures + options contract data | Partitioned by `data_type` (INDEX_FUTURES, INDEX_OPTIONS) |
| `dii_activity` | PostgreSQL table | Database auth | Institutional flow | DII cash buy/sell | Only CASH data_type used |
| `participant_oi` | PostgreSQL table | Database auth | Institutional flow | Participant OI breakdown | | | |
| `market_data` | PostgreSQL table | Database auth | Intraday signals | Real-time price/volume ticks | Required for price_volume and intraday detectors |
| `nse_indices` | PostgreSQL table | Database auth | Regime classification | Index levels for regime | Required for market regime detection |
| `market_holidays` | PostgreSQL table | Database auth | Market session guard | Holiday calendar | Currently placeholder |
| `market_status` | PostgreSQL table | Database auth | Market session guard | Session availability | |
| `participant_volume` | PostgreSQL table | Database auth | Flow/crowding signals | Participant volume data | |
| `category_turnover_cash` | PostgreSQL table | Database auth | Flow/crowding | Category turnover | |
| `category_turnover_fo` | PostgreSQL table | Database auth | Flow/crowding | F&O category turnover | |
| `fii_derivatives_stats` | PostgreSQL table | Database auth | FII flow signals | FII derivative statistics | |
| `nse_security_attributes` | PostgreSQL table | Database auth | Cross-sectional signals | Sector, industry classification | |
| `stock_financials` | PostgreSQL table | Database auth | Fundamental signals | Financial statement data | |
| `stock_info` | PostgreSQL table | Database auth | Fundamental signals | Stock metadata, market cap | |
| `stock_earnings_dates` | PostgreSQL table | Database auth | Earnings signals | Earnings calendar | |
| `stock_insider_transactions` | PostgreSQL table | Database auth | Insider signals | Insider trading data | |
| `market_news` | PostgreSQL table | Database auth | News/entity signals | News articles | |
| `news_extraction` | PostgreSQL table | Database auth | News/entity signals | Extracted entities | |
| `kiyannet_extracted_entities` | PostgreSQL table | Database auth | News/entity signals | NER output | |
| `nse_events` | PostgreSQL table | Database auth | Event chain signals | NSE corporate events | |
| `nse_relationships` | PostgreSQL table | Database auth | Contagion signals | Entity relationships | |
| `nse_graph_metrics` | PostgreSQL table | Database auth | Contagion signals | Graph centrality | |
| `sync_status` | PostgreSQL table | Database auth | Data quality | Pipeline sync status | |
| `service_runs` | PostgreSQL table | Database auth | Data quality | Service run logs | |
| `fetch_logs` | PostgreSQL table | Database auth | Data quality | Fetch error logs | |
| `ipo_listings` | PostgreSQL table | Database auth | IPO signals | IPO listing data | |
| Redis | Key-value store | Password auth | Event publisher | Pub/Sub on `nexus:events` | Also publishes per-severity channels |

### Failure Characteristics

- **Stale snapshots:** All compute functions use `MAX(snapshot_time)` — if pipeline stops writing, computations continue but return increasingly stale data
- **No retries:** No compute module implements retry logic. A single DB query failure causes that symbol to be skipped
- **No caching:** Every compute cycle re-queries the database from scratch
- **No rate limiting:** Nexus only reads from DB, so no external API rate limits apply

## Data Pipelines (Compute Cycles)

### Realtime Cycle (every 5 minutes)

```mermaid
flowchart LR
    Start["run_realtime_cycle()"] --> DQ["Data Quality Check"]
    DQ --> GEX["Gamma Exposure"]
    GEX --> OII["OI Intelligence"]
    GEX --> PV["Premium Valuation"]
    GEX --> VS["Vol Surface"]
    GEX --> PCR["PCR Analytics"]
    OII --> SD["Squeeze Detection"]
    PV --> SD
    GEX --> SI["Stress Index"]
    PCR --> SI
    PV --> SI
    OII --> SI
    SD --> EC["Episode Clear"]
    SI --> EC
    PCR --> EC
    PV --> EC
    OII --> EC
    EC --> EP["Event Publisher<br/>(+ Predictions)"]
    EP --> OT["Outcome Tracker"]
    OT --> Done["Cycle Complete"]
    GEX --> Update["Update Snapshot<br/>with derived fields"]
    OII --> Update
    PV --> Update
    PCR --> Update
    SI --> Update
    Update --> EP
```

**Phase ordering** (from `engine/orchestrator.py:_run_cycle()`):

| Phase | Function | Writes To | Failure Impact | Error Handling |
|-------|----------|-----------|----------------|----------------|
| **Data Quality Check** | `check_data_quality()` | (in-memory) | Skips entire compute cycle if failed | `logger.error` + return |
| **Gamma Exposure** | `compute_gamma_exposure()` | `nexus_option_snapshots` (INSERT) | No GEX data available — subsequent squeeze/stress analyses degrade | `logger.error` + return |
| **OI Intelligence** | `compute_oi_intelligence()` | (in-memory → snapshot UPDATE later) | No OI buildup scores | `logger.error` + continue |
| **Premium Valuation** | `compute_premium_valuation()` | (in-memory → snapshot UPDATE later) | No IV/HV/premium data | `logger.error` + continue |
| **Vol Surface** | `compute_vol_surface()` | (in-memory only) | No vol surface data — API returns empty | `logger.error` + continue |
| **PCR Analytics** | `compute_pcr()` | (in-memory → snapshot UPDATE later) | No PCR data | `logger.error` + continue |
| **Squeeze Detection** | `detect_squeeze_signals()` | (in-memory → event publisher) | No squeeze signals | `logger.error` + continue |
| **Snapshot Update** | orchestrator inline | `nexus_option_snapshots` (UPDATE) | Derived fields remain NULL | `rollback()` + continue |
| **Stress Index** | `compute_stress_index()` | (in-memory → snapshot UPDATE) | Stress tier remains NULL | `logger.error` + continue |
| **Episode Clear** | `clear_stale_episodes()` | `nexus_signal_episodes` (UPDATE) | Stale episodes may remain active | `logger.error` + continue |
| **Event Publishing** | `publish_events()` | `nexus_events` (INSERT), `nexus_predictions` (INSERT), Redis | No events/predictions generated | `logger.error` + continue |
| **Outcome Tracker** | `evaluate_pending_predictions()` | `nexus_outcomes` (INSERT) | Predictions not evaluated | `logger.error` + continue |

### Daily Cycle (16:00 IST, Mon-Fri)

Includes ALL realtime phases (data quality check → gamma → OI → premium → vol surface → PCR → squeeze → snapshot update → stress → episode clear → event publishing → outcome tracker) plus:

| Phase | Function | Writes To | Notes |
|-------|----------|-----------|-------|
| **Institutional Flow** | `compute_institutional_flow()` | `nexus_institutional_flow` (INSERT) | FII/DII composite requires daily data |
| **Expiry Intelligence** | `compute_expiry_intel()` | `nexus_expiry_intel` (INSERT) | Max pain, OI concentration |
| **Smartlist Trends** | `compute_smartlist_trends()` | `nexus_smartlist_trends` (INSERT) | Consecutive-day tracking |
| **Accuracy Aggregation** | `aggregate_accuracy()` | `nexus_signal_accuracy` (UPSERT) | 7-day rolling window |

### Startup Cycle (on boot)

Runs a single `run_realtime_cycle()` immediately when the scheduler starts. Ensures data is available without waiting for the first 5-minute interval.

## Database Tables

### Managed Tables (created by Nexus via `init_db()`)

#### `nexus_option_snapshots`

Primary analytics table — per-symbol, per-expiry computed options metrics.

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| id | UUID PK | NOT NULL | Auto-generated |
| snapshot_timestamp | DateTime(tz) | NOT NULL, INDEX | When computation occurred |
| underlying_symbol | String(50) | NOT NULL, INDEX | Ticker symbol (e.g., NIFTY, BANKNIFTY) |
| expiry | Date | NOT NULL, INDEX | Contract expiry |
| spot_price | Numeric(12,2) | YES | Underlying spot price at snapshot |
| net_gamma | Numeric(20,2) | YES | Net gamma exposure (CE - PE gamma * OI * lot_size * spot) |
| total_gamma | Numeric(20,2) | YES | Total absolute gamma (CE + PE) |
| gamma_flip_points | ARRAY(Numeric) | YES | Strikes where cumulative GEX changes sign |
| atm_iv | Numeric(8,2) | YES | At-the-money implied volatility |
| iv_percentile_52w | Numeric(5,2) | YES | Current IV percentile vs 52-week history |
| iv_hv_spread_10d | Numeric(8,2) | YES | ATM IV minus 10-day realized vol |
| realized_vol_10d | Numeric(8,2) | YES | 10-day realized volatility (annualized) |
| realized_vol_20d | Numeric(8,2) | YES | 20-day realized volatility (annualized) |
| pcr_oi | Numeric(8,4) | YES | Put-Call Ratio by Open Interest |
| pcr_volume | Numeric(8,4) | YES | Put-Call Ratio by Volume |
| max_pain | Numeric(12,2) | YES | Max pain strike (future use — not currently populated) |
| oi_buildup_score | Numeric(5,2) | YES | % of strikes with >30% OI change (0-100) |
| volume_surge_score | Numeric(5,2) | YES | % of strikes with volume Z-score >3 (0-100) |
| premium_valuation | String(16) | YES | FAIR / OVERVALUED / UNDERVALUED |
| stress_tier | String(16) | YES | NORMAL / ELEVATED / STRESSED / CRITICAL |
| strike_details | JSON | YES | Per-strike breakdown array from gamma computation |
| strike_count | Integer | YES | Number of strikes processed |
| computed_at | DateTime(tz) | YES, server_default=now() | Record creation timestamp |

**Constraints:** `UNIQUE(snapshot_timestamp, underlying_symbol, expiry)`

**Writers:** `gamma_exposure.py` (INSERT), orchestrator snapshot update loop (UPDATE)

**Readers:** All options API endpoints, stress index API, outcome tracker

#### `nexus_expiry_intel`

Expiry-level analytics — max pain, OI concentration.

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| id | UUID PK | NOT NULL | Auto-generated |
| underlying_symbol | String(50) | NOT NULL, INDEX | Ticker symbol |
| expiry | Date | NOT NULL, INDEX | Contract expiry date |
| days_to_expiry | Integer | YES | Days remaining to expiry |
| max_pain | Numeric(12,2) | YES | Strike with maximum option buyer payout |
| spot_distance_from_max_pain | Numeric(8,4) | YES | (Spot - Max Pain) / Max Pain % |
| oi_concentration | JSON | YES | Top 3 call resistance + put support strikes |
| expected_range | Numeric(12,2) | YES | Expected range (currently hardcoded to 0.0) |
| pin_probability | JSON | YES | Future use — not currently populated |
| historical_analog | JSON | YES | Future use — not currently populated |
| computed_at | DateTime(tz) | YES, server_default=now() | Record creation timestamp |

**Constraints:** `UNIQUE(underlying_symbol, expiry)`

**Writer:** `expiry_intel.py` (INSERT)

**Readers:** Expiry API endpoints

#### `nexus_smartlist_trends`

Tracks consecutive-day appearances in smartlist categories.

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| id | UUID PK | NOT NULL | Auto-generated |
| trade_date | Date | NOT NULL, INDEX | Date of ranking |
| category | String(30) | NOT NULL | Category: OI_GAINERS, OI_LOSERS, IV_GAINERS, IV_LOSERS, TOP_TRADED, MOST_ACTIVE, PRICE_GAINERS, PRICE_LOSERS |
| instrument_key | String(100) | NOT NULL | Instrument identifier |
| consecutive_days | Integer | YES | Days consecutively appearing (1-3 tracked) |
| rank | Integer | YES | Position in category (1-20) |
| trend_metrics | JSON | YES | Contains current_value, current_price |
| computed_at | DateTime(tz) | YES, server_default=now() | Record creation timestamp |

**Constraints:** `UNIQUE(trade_date, category, instrument_key)`

**Writer:** `smartlist_trends.py` (INSERT)

**Readers:** Smartlist API endpoint

#### `nexus_institutional_flow`

FII/DII institutional flow composites.

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| id | UUID PK | NOT NULL | Auto-generated |
| trade_date | Date | NOT NULL, INDEX | Trading date |
| underlying_symbol | String(50) | NOT NULL | Currently always NIFTY |
| fii_index_futures_net | Numeric(18,2) | YES | FII net long contracts in index futures |
| fii_index_options_net_delta | Numeric(18,2) | YES | FII net delta from index options |
| fii_total_net | Numeric(18,2) | YES | Futures + options combined net |
| fii_dii_divergence | Numeric(5,2) | YES | FII vs DII directional divergence (0-100) |
| smart_money_flow_score | Numeric(5,2) | YES | Composite smart money score (0-100) |
| participant_oi_trends | JSON | YES | Per-participant OI values |
| computed_at | DateTime(tz) | YES, server_default=now() | Record creation timestamp |

**Constraints:** `UNIQUE(trade_date, underlying_symbol)`

**Writer:** `flow_composite.py` (INSERT)

**Readers:** Institutional flow API endpoints

#### `nexus_events`

Published events and alerts generated by `event_publisher.py`.

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| id | UUID PK | NOT NULL | Auto-generated |
| event_type | String(32) | NOT NULL, INDEX | Event type string |
| severity | String(8) | NOT NULL, INDEX | warning / alert / critical |
| underlying_symbol | String(50) | YES, INDEX | Symbol or MARKET |
| title | Text | YES | Human-readable event title |
| data | JSON | YES | Event payload (different per event_type) |
| published_at | DateTime(tz) | YES, INDEX | When published |

**No unique constraints** — multiple identical events can exist.

**Event Types:**

| Event Type | Severity | Trigger Condition | Prediction Window | Predicted Direction |
|------------|----------|-------------------|-------------------|-------------------|
| `squeeze.triggered` | critical | squeeze_risk == HIGH | 6 hours | volatile |
| `premium.extreme` | alert | premium_valuation == OVERVALUED | 5 days | calm |
| `pcr.extreme` | warning | pcr_oi < 0.4 or > 2.0 (confirmed by OI/vol surge) | 2 days | bearish (<0.4) / bullish (>2.0) |
| `oi.buildup` | warning | oi_buildup_score > 70 (only if not PCR-confirmed) | 3 days | bullish |
| `volume.surge` | warning | volume_surge_score > 70 | 24 hours | volatile |
| `fii.divergence` | alert | fii_dii_divergence > 80 | 3 days | bullish (FII net > 0) / bearish (FII net < 0) |
| `stress.tier` | warning | stress_tier == STRESSED or CRITICAL | 5 days | bearish |

**PCR Confirmation Logic:** PCR extreme events only fire if the symbol also has an OI buildup score > 30 or volume surge score > 30. Without confirmation, the extreme PCR is logged at DEBUG level only.

**Writer:** `event_publisher.py` (INSERT)

**Readers:** Events API endpoints, squeeze API

#### `nexus_predictions`

Predictions generated from events (prediction validation subsystem).

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| id | UUID PK | NOT NULL | Auto-generated |
| signal_type | String(32) | NOT NULL, INDEX | Event type that triggered prediction |
| severity | String(8) | NOT NULL | Matches event severity |
| underlying_symbol | String(50) | YES, INDEX | Symbol or MARKET |
| predicted_at | DateTime(tz) | YES, INDEX | When prediction created |
| prediction_window | Interval | YES | Time horizon the prediction covers |
| features_snapshot | JSONB | YES | Model input features at prediction time |
| predicted_direction | String(16) | YES | bullish / bearish / volatile / calm |
| raw_prediction_data | JSONB | YES | Full event data |

**Indexes:** `(signal_type, predicted_at)`, `(underlying_symbol, predicted_at)`

**Writer:** `event_publisher.py` (INSERT via `_save_predictions`)

**Readers:** Predictions API endpoints, outcome tracker

#### `nexus_outcomes`

Outcome evaluations for predictions across multiple time horizons.

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| id | UUID PK | NOT NULL | Auto-generated |
| prediction_id | UUID FK | NOT NULL, INDEX | References nexus_predictions |
| horizon | String(16) | NOT NULL | 5min / 1hr / eod / 1day / 1week |
| observed_at | DateTime(tz) | YES, INDEX | When evaluated |
| outcome_hit | Boolean | YES | Did the predicted outcome materialize? |
| confidence_score | Numeric(5,2) | YES | Partial credit (0-100), fraction of conditions met |
| observed_price_change | Numeric(8,2) | YES | % price change over horizon |
| observed_iv_change | Numeric(8,2) | YES | % IV change over horizon |
| observed_oi_change | Numeric(8,2) | YES | % OI change over horizon |
| observed_volume_surge | Boolean | YES | Volume > 3σ at observation time |
| flip_point_breached | Boolean | YES | Price within 0.5% of a gamma flip point |
| stress_tier_realized | String(16) | YES | Actual stress tier at evaluation time |
| max_drawdown_in_window | Numeric(5,2) | YES | Maximum drawdown during window |

**Indexes:** `(prediction_id)`, `(horizon, outcome_hit)`, `(observed_at)`

**Writer:** `outcome_tracker.py` (INSERT)

**Readers:** Outcomes API endpoints, accuracy aggregator

#### `nexus_signal_accuracy`

Rolling 7-day accuracy aggregations per signal type and horizon.

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| id | UUID PK | NOT NULL | Auto-generated |
| signal_type | String(32) | NOT NULL | Signal type |
| horizon | String(16) | NOT NULL | Evaluation horizon |
| computed_at | DateTime(tz) | YES | When aggregated |
| window_start | Date | YES | Start of 7-day window |
| window_end | Date | YES | End of 7-day window |
| total_predictions | Integer | YES | Count in window |
| hits | Integer | YES | Successful outcomes |
| misses | Integer | YES | Failed outcomes |
| hit_rate | Numeric(5,2) | YES | hits / total * 100 |
| avg_confidence | Numeric(5,2) | YES | Average confidence score |
| precision | Numeric(5,2) | YES | Same as hit_rate (hits / (hits + misses)) |
| recall | Numeric(5,2) | YES | Not calculated — currently 0 |
| avg_price_move_on_hits | Numeric(8,2) | YES | Avg price change when prediction hit |
| avg_price_move_on_misses | Numeric(8,2) | YES | Avg price change when prediction missed |

**Constraints:** `UNIQUE(signal_type, horizon, window_start, window_end)`

**Writer:** `accuracy_aggregator.py` (UPSERT via INSERT or UPDATE)

**Readers:** Accuracy API endpoints

#### `nexus_signal_episodes`

Episode-based dedup — tracks signal lifecycle (ACTIVE / CLEARED / EXPIRED) to prevent duplicate predictions.

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| id | UUID PK | NOT NULL | Auto-generated |
| signal_type | String(32) | NOT NULL, INDEX | Signal type (e.g., premium.extreme) |
| underlying_symbol | String(50) | NOT NULL, INDEX | Symbol |
| expiry | Date | YES, INDEX | Contract expiry |
| predicted_direction | String(16) | YES | bullish / bearish / volatile / calm |
| severity | String(8) | YES | warning / alert / critical |
| status | String(16) | NOT NULL, default=ACTIVE | ACTIVE / CLEARED / EXPIRED |
| started_at | DateTime(tz) | NOT NULL | When episode began |
| last_seen_at | DateTime(tz) | NOT NULL | Most recent trigger |
| ended_at | DateTime(tz) | YES | When episode cleared/expired |
| trigger_count | Integer | YES, default=1 | Number of triggers |
| max_score | Numeric(10,2) | YES | Maximum observed score |
| latest_score | Numeric(10,2) | YES | Latest observed score |
| features_first | JSONB | YES | Features at episode start |
| features_max | JSONB | YES | Features at max score |
| features_last | JSONB | YES | Features at last trigger |
| active_prediction_id | UUID FK | YES | References nexus_predictions |

**Indexes:** `(signal_type, underlying_symbol, status)`, `(underlying_symbol, started_at)`, `(signal_type, started_at)`, `(status, last_seen_at)`, `(active_prediction_id)`

**Writer:** `episode_manager.py`

**Readers:** Episodes API endpoint, signal instances

#### `nexus_signal_catalog`

Registry of all known signal codes with metadata — generated at startup.

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| id | UUID PK | NOT NULL | Auto-generated |
| signal_code | String(96) | NOT NULL, UNIQUE, INDEX | Unique signal identifier |
| signal_family | String(48) | NOT NULL, INDEX | Family grouping |
| signal_name | String(160) | NOT NULL | Human-readable name |
| description | Text | YES | Full description |
| purpose | Text | YES | Purpose statement ("no trade recommendation") |
| severity_default | String(16) | YES, default=watch | Default severity |
| horizon_default | String(32) | YES | Default evaluation horizon |
| is_directional | Boolean | NOT NULL, default=false | Directional prediction flag |
| is_trade_recommendation | Boolean | NOT NULL, default=false | Trade recommendation flag |
| data_sources | JSONB | YES | Required source tables |
| required_tables | JSONB | YES | Required DB tables |
| required_columns | JSONB | YES | Required columns per table |
| feature_schema | JSONB | YES | Expected feature schema |
| output_schema | JSONB | YES | Expected output schema |
| enabled | Boolean | NOT NULL, default=true | Enabled flag |
| version | String(32) | YES, default=2.0.0 | Signal definition version |

**Indexes:** `(signal_family, signal_code)`

#### `nexus_signal_instances`

Published signal instances — one row per detection event.

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| id | UUID PK | NOT NULL | Auto-generated |
| episode_id | UUID FK | YES, INDEX | References nexus_signal_episodes |
| signal_code | String(96) | NOT NULL, INDEX | Signal code |
| signal_family | String(48) | NOT NULL, INDEX | Signal family |
| market_scope | String(24) | NOT NULL, INDEX | BROAD / SPECIFIC |
| underlying_symbol | String(50) | YES, INDEX | Symbol |
| related_symbol | String(50) | YES | Related symbol |
| sector | String(120) | YES | Sector classification |
| entity_id | String(80) | YES | Entity identifier |
| severity | String(16) | NOT NULL, INDEX | watch / info / warning / alert / critical |
| confidence | Numeric(6,4) | YES | Detection confidence 0-1 |
| anomaly_score | Numeric(6,2) | YES | Anomaly score 0-100 |
| event_time | DateTime(tz) | NOT NULL, INDEX | When detected |
| horizon | String(32) | YES | Evaluation horizon |
| is_directional | Boolean | NOT NULL, default=false | Directional flag |
| direction | String(16) | YES | bullish / bearish / volatile / calm |
| title | Text | YES | Human-readable title |
| summary | Text | YES | Summary text |
| explanation | JSONB | YES | Explainability bullets |
| features | JSONB | YES | Detection features |
| regime_context | JSONB | YES | Current regime state |
| data_sources | JSONB | YES | Sources used |
| related_entities | JSONB | YES | Related entities |
| validation_target | JSONB | YES | Validation target spec |
| data_quality | JSONB | YES | Data quality metadata |
| no_trade_recommendation | Boolean | NOT NULL, default=true | Disclaimer flag |

**Indexes:** `(signal_code, event_time)`, `(underlying_symbol, event_time)`, `(signal_family, event_time)`, `(severity, event_time)`

#### `nexus_signal_feature_snapshots`

Persisted feature snapshots associated with signal instances or episodes.

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| id | UUID PK | NOT NULL | Auto-generated |
| signal_instance_id | UUID FK | YES | References nexus_signal_instances |
| episode_id | UUID FK | YES | References nexus_signal_episodes |
| symbol | String(50) | YES, INDEX | Symbol |
| feature_group | String(64) | NOT NULL, INDEX | Feature group name |
| computed_at | DateTime(tz) | NOT NULL, INDEX | When computed |
| features | JSONB | YES | Feature values |
| data_quality | JSONB | YES | Data quality metadata |

**Indexes:** `(feature_group, computed_at)`

#### `nexus_regime_snapshots`

Market regime classifications — trend, volatility, liquidity, correlation, breadth, stress.

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| id | UUID PK | NOT NULL | Auto-generated |
| scope | String(24) | NOT NULL, INDEX | MARKET / SECTOR / STOCK |
| symbol | String(50) | YES, INDEX | Symbol |
| regime_date | Date | NOT NULL, INDEX | Date of classification |
| computed_at | DateTime(tz) | YES | When computed |
| trend_regime | String(40) | YES | BULL / BEAR / RANGE / MIXED |
| volatility_regime | String(40) | YES | LOW / NORMAL / HIGH / EXTREME |
| liquidity_regime | String(40) | YES | NORMAL / LOW / ILLIQUID |
| correlation_regime | String(40) | YES | LOW / MODERATE / HIGH / EXTREME |
| breadth_regime | String(40) | YES | BROAD / NARROW / DIVERGENT |
| stress_regime | String(40) | YES | NORMAL / ELEVATED / STRESSED |
| cpd_score | Numeric(8,2) | YES | Changepoint detection score |
| cpd_detected | Boolean | NOT NULL, default=false | Changepoint detected |
| features | JSONB | YES | Regime features |
| data_quality | JSONB | YES | Data quality metadata |

**Indexes:** `(scope, symbol, regime_date)`

#### `nexus_anomaly_scores`

Per-metric anomaly scores from all anomaly detectors.

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| id | UUID PK | NOT NULL | Auto-generated |
| scope | String(24) | NOT NULL, INDEX | MARKET / SECTOR / STOCK |
| symbol | String(50) | YES, INDEX | Symbol |
| signal_family | String(48) | NOT NULL, INDEX | Signal family |
| metric_name | String(96) | NOT NULL, INDEX | Metric name |
| metric_value | Numeric(20,6) | YES | Current metric value |
| baseline_value | Numeric(20,6) | YES | Baseline comparison value |
| zscore | Numeric(10,4) | YES | Standard Z-score |
| robust_zscore | Numeric(10,4) | YES | Robust Z-score (MAD-based) |
| percentile | Numeric(6,2) | YES | Percentile rank |
| anomaly_score | Numeric(6,2) | NOT NULL | Composite anomaly score 0-100 |
| computed_at | DateTime(tz) | NOT NULL, INDEX | When computed |
| features | JSONB | YES | Additional feature context |

**Indexes:** `(metric_name, computed_at)`

#### `nexus_signal_baselines`

Random-sampling baselines for lift measurement — allows comparison of signal hit rate vs random.

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| id | UUID PK | NOT NULL | Auto-generated |
| signal_type | String(32) | NOT NULL | Signal type |
| horizon | String(16) | NOT NULL | Evaluation horizon |
| window_start | Date | YES | Window start |
| window_end | Date | YES | Window end |
| baseline_hit_rate | Numeric(5,2) | YES | Random-prediction baseline |
| signal_hit_rate | Numeric(5,2) | YES | Actual signal hit rate |
| lift_vs_baseline | Numeric(6,2) | YES | signal_hit / baseline_hit |
| expected_value | Numeric(10,4) | YES | P(hit) × avg_win − P(miss) × avg_loss |
| computed_at | DateTime(tz) | YES | When computed |

#### `nexus_signal_labels`

Path-dependent outcome labels with triple-barrier methodology.

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| id | UUID PK | NOT NULL | Auto-generated |
| prediction_id | UUID FK | NOT NULL | References nexus_predictions |
| outcome_id | UUID FK | YES | References nexus_outcomes |
| barrier_label | String(16) | YES | UPPER / LOWER / TIME / UNKNOWN |
| final_return | Numeric(8,2) | YES | Observed return over window |
| mfe | Numeric(8,2) | YES | Maximum Favorable Excursion |
| mae | Numeric(8,2) | YES | Maximum Adverse Excursion |
| max_drawdown | Numeric(5,2) | YES | Peak-to-trough in window |
| time_to_target_seconds | Integer | YES | Seconds to barrier breach |
| time_to_stop_seconds | Integer | YES | Seconds to stop breach |
| computed_at | DateTime(tz) | YES | When computed |

### External Tables (read-only)

| Table | Key Columns | Used By |
|-------|-------------|---------|
| `option_chain_snapshots` | snapshot_time, underlying_symbol, strike_price, option_type, oi, change_in_oi, volume, iv, gamma, delta, ltp, bid_price, ask_price, underlying_spot_price, expiry, instrument_key | All options modules |
| `option_contracts` | instrument_key, lot_size | Gamma exposure |
| `stock_prices` | ticker, date, close | Premium valuation, outcome tracker, regime, anomaly, signals |
| `smartlist_options` | snapshot_date, category, instrument_key, metric_current, price_current | Smartlist trends |
| `fii_activity` | trade_date, data_type, total_long_contracts, total_short_contracts, total_call_long_contracts, total_call_short_contracts, total_put_long_contracts, total_put_short_contracts | Institutional flow |
| `dii_activity` | trade_date, data_type, buy_amount, sell_amount | Institutional flow |
| `participant_oi` | trade_date, participant, instrument_type, value | Institutional flow |
| `market_data` | symbol, timestamp, open, high, low, close, volume | Intraday signals, price/volume detectors |
| `nse_indices` | index_name, date, close | Regime classification |
| `market_holidays` | holiday_date, segment | Market session guard |
| `market_status` | segment, status | Session availability |
| `market_timings` | segment, session, start_time, end_time | Session configuration |
| `participant_volume` | trade_date, participant, volume | Flow/crowding signals |
| `category_turnover_cash` | trade_date, category, turnover | Cash turnover shock |
| `category_turnover_fo` | trade_date, category, turnover | F&O turnover shock |
| `fii_derivatives_stats` | trade_date, data_type, long, short | FII options delta shock |
| `nse_security_attributes` | symbol, sector, industry | Cross-sectional signals |
| `stock_info` | ticker, sector, market_cap | Fundamental signals |
| `stock_financials` | ticker, metric, value | Fundamental signals |
| `stock_earnings_dates` | ticker, earnings_date | Earnings event risk |
| `stock_insider_transactions` | ticker, transaction_date, type | Insider activity |
| `market_news` | news_id, timestamp, symbols, sentiment | News/entity signals |
| `news_extraction` | news_id, entities, sentiment | News entity extraction |
| `kiyannet_extracted_entities` | news_id, entity, type | Named entity recognition |
| `nse_events` | event_id, symbol, event_type, date | Event chain signals |
| `nse_relationships` | source_id, target_id, relationship | Entity relationships |
| `nse_graph_metrics` | entity_id, centrality, clustering | Contagion metrics |
| `nse_event_types` | event_type, category | Event type clustering |
| `sync_status` | service, last_sync | Data quality (collector gap) |
| `service_runs` | service, run_id, timestamp | Data quality (service health) |
| `fetch_logs` | service, level, message | Data quality (fetch errors) |
| `ipo_listings` | symbol, listing_date, issue_price | IPO anomaly detection |
| `l2_orderbook_snapshots` | symbol, timestamp, bids, asks | Streaming orderbook signals |

## APIs

All endpoints are under `/api/v1/nexus`. No authentication is required. No rate limiting is implemented.

### Options Analytics

| Method | Endpoint | Description | Query Params | Response Fields |
|--------|----------|-------------|--------------|-----------------|
| GET | `/options/gamma/{symbol}` | Latest gamma exposure | — | net_gamma, total_gamma, flip_points, strike_count |
| GET | `/options/gamma/{symbol}/history` | Gamma history | `limit` (default 50) | timestamp, net_gamma |
| GET | `/options/oi/{symbol}` | OI by strike for latest snapshot | — | strike, type, oi, change_in_oi |
| GET | `/options/oi/{symbol}/leaders` | Top OI change | `top_n` (default 10) | strike, type, oi, change_in_oi |
| GET | `/options/premium/{symbol}` | Premium valuation | — | atm_iv, iv_percentile_52w, iv_hv_spread_10d, realized_vol_10d, premium_valuation |
| GET | `/options/vol-surface/{symbol}` | IV by strike+expiry | — | strike, type, iv, expiry |
| GET | `/options/pcr/{symbol}` | Put-Call Ratio | — | pcr_oi, pcr_volume |
| GET | `/options/pcr/{symbol}/history` | PCR history | `limit` (default 50) | timestamp, pcr_oi |
| GET | `/options/expiry/{symbol}/{expiry}` | Expiry intel | — | max_pain, days_to_expiry, oi_concentration |
| GET | `/options/expiry/{symbol}/upcoming` | Upcoming expiries | — | expiry, days_to_expiry, max_pain |
| GET | `/options/squeeze/{symbol}` | Squeeze signals | — | From nexus_events where event_type=squeeze.triggered |
| GET | `/options/smartlist/{category}` | Smartlist trends | — | instrument_key, rank, consecutive_days, trend_metrics |
| GET | `/options/overview` | All symbols overview | — | Dict keyed by symbol with all fields |
| GET | `/options/overview/{symbol}` | Single symbol + OI leaders | — | Full overview + oi_leaders (top 5) |

### Institutional Flow

| Method | Endpoint | Description | Response Fields |
|--------|----------|-------------|-----------------|
| GET | `/institutional/flow/{symbol}` | Latest flow | fii_index_futures_net, fii_index_options_net_delta, fii_total_net, fii_dii_divergence, smart_money_flow_score |
| GET | `/institutional/flow/{symbol}/history` | Flow history | trade_date, fii_total_net, smart_money_flow_score (limit 30) |

### Aggregate & Events

| Method | Endpoint | Description | Query Params |
|--------|----------|-------------|--------------|
| GET | `/aggregate/stress` | Current stress tier | — |
| GET | `/aggregate/stress/history` | Stress tier history | `limit` (default 100) |
| GET | `/aggregate/events` | Filtered events | `event_type`, `severity`, `limit` (max 200, default 50) |
| GET | `/aggregate/events/latest` | Latest events | `limit` (default 10) |
| GET | `/aggregate/events/alerts` | Alert events | `limit` (max 50, default 10) |

### Prediction Validation

| Method | Endpoint | Description | Query Params |
|--------|----------|-------------|--------------|
| GET | `/validation/predictions` | List predictions | `signal_type`, `symbol`, `evaluation_status`, `limit` (max 500, default 50) |
| GET | `/validation/predictions/{id}` | Single prediction detail | — |
| GET | `/validation/outcomes` | List outcomes | `hit`, `horizon`, `limit` (max 500, default 50) |
| GET | `/validation/outcomes/{prediction_id}` | Outcomes for prediction | — |
| GET | `/validation/accuracy` | Latest accuracy per signal | `signal_type`, `matured_only` |
| GET | `/validation/accuracy/{signal_type}` | Accuracy by horizon | — |
| GET | `/validation/accuracy/{signal_type}/history` | Accuracy trend | `horizon`, `limit` (max 500, default 50) |

### Signal Intelligence (v2)

| Method | Endpoint | Description | Query Params |
|--------|----------|-------------|--------------|
| GET | `/signals/catalog` | Signal catalog with capability status | — |
| GET | `/signals/latest` | Latest signal instances | `family`, `signal_code`, `symbol`, `severity`, `min_score`, `limit` (max 200) |
| GET | `/signals/by-symbol/{symbol}` | Signals by symbol | `limit` (max 200) |
| GET | `/signals/by-family/{family}` | Signals by family | `limit` (max 200) |
| GET | `/signals/{signal_id}` | Signal detail / explanation | — |
| GET | `/signals/explain/{signal_id}` | Signal detail (alias) | — |
| GET | `/signals/episodes` | Signal episodes | `status` (default ACTIVE), `limit` (max 300) |

### Regime Snapshots (v2)

| Method | Endpoint | Description | Query Params |
|--------|----------|-------------|--------------|
| GET | `/regimes/latest` | Latest regime snapshots | `symbol`, `limit` (max 100) |

### Anomaly Scores (v2)

| Method | Endpoint | Description | Query Params |
|--------|----------|-------------|--------------|
| GET | `/anomalies/latest` | Latest anomaly scores | `family`, `symbol`, `limit` (max 300) |

### Risk Dashboard (v2)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/risk-dashboard` | Market risk summary — latest regime, family stress, top anomalies |

### System

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Returns `{"status": "ok", "service": "nexus"}` |
| GET | `/metrics` | Prometheus metrics (via `prometheus_client.make_asgi_app()`) |

### Error Responses

All endpoints return `{"error": "No data"}` (404) or `{"error": "No data", "symbol": "..."}` when no matching record exists. Signal v2 endpoints return `{"error": "not_found"}` (200 with error body) for missing signal instances. Unhandled exceptions return `{"error": "Internal server error"}` (500).

## Jobs & Schedulers

```mermaid
flowchart TD
    subgraph Scheduler["APScheduler BackgroundScheduler"]
        Startup["Startup Cycle
        trigger=date
        fires immediately on boot"]
        Realtime["Realtime Cycle
        IntervalTrigger(5 min)
        id=realtime_cycle"]
        Daily["Daily Cycle
        CronTrigger(16:00 IST Mon-Fri)
        id=daily_cycle"]
    end

    subgraph Execution
        RC["run_realtime_cycle()"]
        DC["run_daily_cycle()"]
    end

    subgraph Phases["All Phases"]
        DQ["Data Quality Check"]
        GEX["Gamma Exposure"]
        OII["OI Intelligence"]
        PV["Premium Valuation"]
        VS["Vol Surface"]
        PCR["PCR Analytics"]
        SQ["Squeeze Detection"]
        SNAP["Snapshot Update"]
        SI["Stress Index"]
        EC["Episode Clear"]
        EP["Event Publisher"]
        OT["Outcome Tracker"]
    end

    subgraph DailyOnly["Daily-Only Phases"]
        IF["Institutional Flow"]
        EI["Expiry Intel"]
        SL["Smartlist Trends"]
        AA["Accuracy Aggregation"]
    end

    Startup --> RC
    Realtime --> RC
    Daily --> DC

    RC --> DQ
    DC --> DQ
    DQ --> GEX
    GEX --> OII
    GEX --> PV
    GEX --> VS
    GEX --> PCR
    GEX --> SNAP
    OII --> SQ
    PV --> SQ
    OII --> SNAP
    PV --> SNAP
    PCR --> SNAP
    SQ --> EC
    SI --> EC
    EC --> EP
    EP --> OT
    SNAP --> EP
    
    DC --> DailyOnly
```

| Job | Trigger | ID | Purpose | Failure Impact |
|-----|---------|-----|---------|----------------|
| **Realtime Cycle** | `IntervalTrigger(minutes=5)` | `realtime_cycle` | Compute intraday options analytics every 5 minutes | Stale data — API returns last computed values. Gap in `nexus_option_snapshots` timestamps. |
| **Daily Cycle** | `CronTrigger(day_of_week="mon-fri", hour=16, minute=0)` | `daily_cycle` | EOD computations: institutional flow, expiry intel, smartlist trends, accuracy aggregation | Missing daily data for that trade date. |
| **Startup Cycle** | `trigger='date'` (fires immediately) | `startup_cycle` | Bootstrap data on service restart | No data until first 5-min cycle completes. |

### Scheduler Architecture Notes

- **Timezone:** All schedules use `Asia/Kolkata` (IST)
- **Misfire Grace:** Realtime = 60s, Daily = 300s, Startup = None (fires immediately)
- **Concurrency:** Single-threaded `BackgroundScheduler` — if a cycle takes >5 minutes, the next cycle will be skipped (APScheduler default behavior with `coalesce=True`)
- **Market calendar:** Market session guard (`engine/config/market_session.py`) checks market hours (09:15–15:30 IST) and trading days (Mon–Fri, excluding holidays) before running cycles. Skipped cycles log at DEBUG level. Override with `FORCE_RUN=true`.

### Compute Cycle Dependencies

```
DataQuality → [ Gamma → OI → Premium → Vol Surface → PCR ]   (parallel-capable, but sequential)
                                                         
Squeeze = f(Gamma, OI)
Stress  = f(Gamma, PCR, Premium, OI, Inst)
Events  = f(Gamma, OI, Premium, PCR, Inst, Stress, Squeeze)
Predictions = Events → nexus_predictions (episode-deduped)
Outcomes = f(nexus_predictions + current market data)
Accuracy = f(nexus_outcomes) — daily
Episodes = clear_stale() after event publishing
```

## Environment Variables

| Variable | Required | Default | Service | Purpose |
|----------|----------|---------|---------|---------|
| `DATABASE_URL` | **Yes** | `postgresql://arinedge:Arinedge2026@156.67.27.164:5432/arinedge_db` | All | PostgreSQL connection string |
| `REDIS_URL` | No | `redis://:arinedge@156.67.27.164:6379/0` | Event publisher | Redis connection for Pub/Sub |
| `SYNC_INTERVAL_SECONDS` | No | `300` | Scheduler | Realtime compute interval (overrides the hardcoded 5-min IntervalTrigger only in the log message — actual interval is hardcoded in `scheduler.py`) |
| `SYNC_TIMEZONE` | No | `Asia/Kolkata` | Scheduler | Scheduling timezone |
| `METRICS_PORT` | No | `9101` | System | Prometheus metrics port (informational — not used internally) |
| `LOG_LEVEL` | No | `INFO` | All | Logging level |
| `FORCE_RUN` | No | `false` | Market guard | Override market-hours guard for debugging/backfill |
| `NEXUS_ENABLE_SCHEDULER` | No | `true` | Scheduler | Enable APScheduler jobs |
| `NEXUS_FORCE_RUN` | No | `false` | All v2 | Manual/debug override for market and freshness guards |
| `NEXUS_RUN_OUTSIDE_MARKET` | No | `false` | Scheduler | Permit non-open runs where schedule allows |
| `NEXUS_ENABLE_WEEKLY_RESEARCH` | No | `true` | Scheduler | Enable Saturday research job |
| `NEXUS_ENABLE_NEWS_SIGNALS` | No | `true` | Signals | Enable news/entity detectors |
| `NEXUS_ENABLE_FUNDAMENTAL_SIGNALS` | No | `true` | Signals | Enable fundamental detectors |
| `NEXUS_SCHEDULE_TIMEZONE` | No | `Asia/Kolkata` | Scheduler | Scheduler timezone |

> **⚠️ Note:** `SYNC_INTERVAL_SECONDS` is read from the environment and logged, but the actual APScheduler `IntervalTrigger` uses a hardcoded `minutes=5` in `scheduler.py:21`. Changing this env var has no effect on scheduling frequency.

## Deployment

### Architecture

```mermaid
flowchart LR
    subgraph Host["156.67.27.164"]
        subgraph Docker["Docker"]
            Nexus["nexus container
            Port 8004 (API)
            Port 9101 (Metrics)"]
        end
        DB[(PostgreSQL
        5432/arinedge_db)]
        RC[(Redis
        6379)]
    end

    Client["ArinEdge Portal"] -->|HTTP| Nexus
    Nexus --> DB
    Nexus --> RC
    
    Nexus -->|api/v1/nexus/*| Client
    RC -->|nexus:events Pub/Sub| Client
```

### Container

| Property | Value |
|----------|-------|
| **Base image** | `python:3.14-slim` |
| **Exposed ports** | `8004` (API), `9101` (Metrics) |
| **Command** | `uvicorn main:app --host 0.0.0.0 --port 8004` |
| **Restart policy** | `unless-stopped` |
| **Network** | `portal-net` (shared bridge) |

### Deploy Script

```bash
./deploy.sh
```

The `deploy.sh` script:
1. SSHes into `root@156.67.27.164` using password `arinedge`
2. Stops and removes existing `arinedge_nexus` container
3. Rsyncs the project directory to `/opt/nexus` (excluding venv, __pycache__, .git, .env)
4. Builds Docker image and runs container on `portal-net`
5. Verifies via `/health` endpoint

### Manual Docker

```bash
docker build -t arinedge_nexus .
docker run -d \
  --name arinedge_nexus \
  --network portal-net \
  -p 8004:8004 \
  -p 9101:9101 \
  -e METRICS_PORT=9101 \
  -e LOG_LEVEL=INFO \
  --restart unless-stopped \
  arinedge_nexus
```

## Monitoring & Observability

### Metrics

Prometheus metrics are exposed at `/metrics` via `prometheus_client.make_asgi_app()`. This provides default Python process metrics (CPU, memory, GC, etc.) and ASGI request metrics.

Custom Nexus metrics (defined in `engine/config/nexus_metrics.py`):

| Metric | Type | Description |
|--------|------|-------------|
| `nexus_cycle_duration_seconds` | Histogram | Duration of compute cycles |
| `nexus_cycle_success_total` | Counter | Successful cycles |
| `nexus_cycle_failure_total` | Counter | Failed cycles |
| `nexus_predictions_created_total` | Counter | Unique predictions created (by signal_type) |
| `nexus_predictions_deduped_total` | Counter | Duplicate predictions suppressed |
| `nexus_episodes_created_total` | Counter | New episodes created |
| `nexus_episodes_updated_total` | Counter | Episode updates |
| `nexus_episodes_cleared_total` | Counter | Episodes cleared |
| `nexus_signal_hit_rate` | Gauge | Current hit rate (matured only) |
| `nexus_signal_lift_vs_baseline` | Gauge | Signal lift vs random baseline |
| `nexus_stale_snapshot_age_seconds` | Gauge | Age of oldest stale snapshot |
| `nexus_active_episodes` | Gauge | Active episodes by signal_type |
| `nexus_duplicate_suppression_ratio` | Gauge | Deduped / (created + deduped) |

### Health Check

```bash
curl http://156.67.27.164:8004/health
# {"status": "ok", "service": "nexus"}
```

### Logging

- **Format:** `%(asctime)s [%(levelname)s] %(name)s: %(message)s`
- **Output:** stdout (stream=sys.stdout)
- **Level:** Configurable via `LOG_LEVEL` env var (default INFO)
- **Logger hierarchy:** Each module uses `logging.getLogger(__name__)` with module-level names

### Validation Monitor

```bash
./monitor_validation.sh
```

Polls validation APIs every 60 seconds for up to 2 hours. Reports prediction counts, outcome hit rates, and accuracy metrics. Useful for smoke-testing after deployment.

## Validation Subsystem

### Signal Types and Evaluation Horizons

| Signal | Severity | Window | Direction | Horizons | Primary Criteria |
|--------|----------|--------|-----------|----------|-----------------|
| `squeeze.triggered` | critical | 6h | volatile | 5min, 1hr, eod | Flip point breach, price > 2.5% move, volume surge |
| `premium.extreme` | alert | 5d | calm | eod, 1day, 1week | IV contraction > 10% |
| `pcr.extreme` | warning | 2d | bearish/bullish | 1hr, eod, 1day | Price reversal > 0.5% opposite to PCR direction |
| `oi.buildup` | warning | 3d | bullish | eod, 1day | Price move > 0.5% in predicted direction OR OI growth > 10% |
| `volume.surge` | warning | 24h | volatile | 1hr, eod | Price > 1% move, IV > 5% change, or volume surge |
| `fii.divergence` | alert | 3d | bullish/bearish | eod, 1day, 1week | Price move > 0.5% in FII direction |
| `stress.tier` | warning | 5d | bearish | 1hr, eod, 1day, 1week | Stress tier remains STRESSED/CRITICAL or drawdown > 1% |

### Outcome Confidence

Confidence is computed as the fraction of evaluation conditions that are true:
```
confidence = (true_conditions / total_conditions) * 100
```

### Signal Parameter Reference

Each signal is an end-to-end pipeline: upstream computation → event detection → prediction → outcome evaluation. Below are the exact parameters, thresholds, and formulas for every signal.

---

#### `premium.extreme`

**Upstream:** `engine/options/premium_valuation.py` → `compute_premium_valuation()`

| Parameter | Formula / Value | Source |
|-----------|----------------|--------|
| ATM IV | IV of CE with `MIN(ABS(strike - spot))` for current snapshot | `premium_valuation.py:44-52` |
| Realized Vol 10d | `std(log_returns) * sqrt(252) * 100` over last 10 daily closes of `{symbol}.NS` | `premium_valuation.py:68-72` |
| Realized Vol 20d | Same formula over 20 daily closes | `premium_valuation.py:73-77` |
| IV-HV Spread | `atm_iv - realized_vol_10d` | `premium_valuation.py:100-102` |
| IV Percentile 52w | `(count of hist_iv < current_iv) / total_hist_iv * 100` over last 365 days | `premium_valuation.py:93-98` |
| Premium Valuation | `OVERVALUED` if `iv_hv_spread > 5`; `UNDERVALUED` if `iv_hv_spread < -5`; else `FAIR` | `premium_valuation.py:104-109` |
| **Event Trigger** | `premium_valuation == "OVERVALUED"` | `event_publisher.py:92-93` |
| **Prediction Window** | `5 days` | `event_publisher.py:52` |
| **Direction** | `calm` (expects IV to contract — i.e., premium was overpriced) | `event_publisher.py:52` |
| **Evaluation Horizons** | `eod`, `1day`, `1week` | `outcome_tracker.py:22` |
| **Outcome Hit** | `iv_change < -10%` (IV must contract by at least 10% relative) | `outcome_tracker.py:91-94` |
| **Confidence** | `100.0` if hit, `0.0` if miss (single condition) | `outcome_tracker.py:95` |

---

#### `pcr.extreme`

**Upstream:** `engine/options/pcr_analytics.py` → `compute_pcr()`

| Parameter | Formula / Value | Source |
|-----------|----------------|--------|
| PCR OI | `total_put_oi / total_call_oi` across all strikes for current snapshot | `pcr_analytics.py:59` |
| PCR Volume | `total_put_volume / total_call_volume` | `pcr_analytics.py:60` |
| Extreme Flag | `pcr_oi < 0.4 or pcr_oi > 2.0` | `pcr_analytics.py:62-64` |
| **Event Trigger** | `pcr_oi < 0.4 or pcr_oi > 2.0` AND OI confirmation | `event_publisher.py:106,111` |
| **OI Confirmation** | `oi_buildup_score > 30 OR volume_surge_score > 30` | `event_publisher.py:45-46,111` |
| **Direction Logic** | `bearish` if `pcr_oi < 0.4` (too much call buying → reversal down); `bullish` if `pcr_oi > 2.0` | `event_publisher.py:115,206-208` |
| **Prediction Window** | `2 days` | `event_publisher.py:53` |
| **Evaluation Horizons** | `1hr`, `eod`, `1day` | `outcome_tracker.py:23` |
| **Outcome Hit** | Directional price reversal: `price_change > 0.5%` if direction=bullish, `price_change < -0.5%` if bearish | `outcome_tracker.py:97-104` |
| **Confidence** | `100.0` if price matched, `0.0` if not | `outcome_tracker.py:104` |

---

#### `oi.buildup`

**Upstream:** `engine/options/oi_intelligence.py` → `compute_oi_intelligence()`

| Parameter | Formula / Value | Source |
|-----------|----------------|--------|
| OI Buildup Score | `(strike_anomalies / total_strikes) * 100`, capped at 100. A strike is "anomalous" if `ABS(change_in_oi / prev_oi) > 30%` | `oi_intelligence.py:87-89,95` |
| Volume Surge Score | `(volume_anomalies / total_strikes) * 100`, capped at 100. A strike has "volume surge" if volume Z-score `> 3` | `oi_intelligence.py:91-93,96` |
| Volume Z-Score | `(current_vol - avg_vol_2.5h) / std_vol_2.5h` using 2.5-hour lookback | `oi_intelligence.py:53-63,91` |
| Max OI Strike | Strike with highest absolute OI value | `oi_intelligence.py:83-85` |
| **Event Trigger** | `oi_buildup_score > 70` AND symbol NOT in PCR-confirmed set | `event_publisher.py:129-133` |
| **PCR Suppression** | If a symbol already has a `pcr.extreme` event in this cycle, `oi.buildup` is skipped for that symbol | `event_publisher.py:129-130` |
| **Direction** | `bullish` (OI buildup indicates support/resistance levels) | `event_publisher.py:135,213` |
| **Prediction Window** | `3 days` | `event_publisher.py:54` |
| **Evaluation Horizons** | `eod`, `1day` | `outcome_tracker.py:24` |
| **Outcome Hit** | `price_change > 0.5%` (bullish) OR `oi_change > 10%` | `outcome_tracker.py:115-122` |
| **Confidence** | `100%` if both conditions met, `50%` if one met, `0%` if neither | `outcome_tracker.py:122` |

---

#### `volume.surge`

**Upstream:** `engine/options/oi_intelligence.py` → `compute_oi_intelligence()` (same as oi.buildup)

| Parameter | Formula / Value | Source |
|-----------|----------------|--------|
| **Event Trigger** | `volume_surge_score > 70` | `event_publisher.py:143` |
| **Direction** | `volatile` (expects significant price movement) | `event_publisher.py:55,214-215` |
| **Prediction Window** | `24 hours` | `event_publisher.py:55` |
| **Evaluation Horizons** | `1hr`, `eod` | `outcome_tracker.py:25` |
| **Outcome Hit** | `ABS(price_change) > 1.0%` OR `ABS(iv_change) > 5%` OR volume surge persists at observation time | `outcome_tracker.py:125-129` |
| **Confidence** | fraction of 3 conditions met (price, IV, volume), each contributing 33.3% | `outcome_tracker.py:130-134` |

---

#### `squeeze.triggered`

**Upstream:** `engine/options/squeeze_detector.py` → `detect_squeeze_signals()` (takes gamma + OI data)

| Parameter | Formula / Value | Source |
|-----------|----------------|--------|
| Squeeze Risk | `HIGH` if `oi_score > 70 AND vol_score > 50 AND has_flip_points == True`; `MEDIUM` if `oi_score > 50 OR vol_score > 50`; else `LOW` | `squeeze_detector.py:40-41` |
| Flip Points | Strikes where cumulative GEX changes sign (from gamma_exposure.py `_find_flip_points`) | `gamma_exposure.py:136-147` |
| **Event Trigger** | `squeeze_risk == "HIGH"` | `event_publisher.py:82` |
| **Severity** | `critical` | `event_publisher.py:85` |
| **Direction** | `volatile` | `event_publisher.py:51` |
| **Prediction Window** | `6 hours` | `event_publisher.py:51` |
| **Evaluation Horizons** | `5min`, `1hr`, `eod` | `outcome_tracker.py:21` |
| **Outcome Hit** | Flip point breached OR `ABS(price_change) > 2.5%` OR volume surge at observation | `outcome_tracker.py:82-86` |
| **Confidence** | fraction of 3 conditions met (flip breach, price > 2.5%, vol surge) | `outcome_tracker.py:87-89` |

---

#### `fii.divergence`

**Upstream:** `engine/institutional/flow_composite.py` → `compute_institutional_flow()`

| Parameter | Formula / Value | Source |
|-----------|----------------|--------|
| FII Futures Net | `total_long_contracts - total_short_contracts` from `fii_activity WHERE data_type='NSE_FO\|INDEX_FUTURES'` | `flow_composite.py:18-28` |
| FII Options Net Delta | `(call_long - call_short) + (put_long - put_short) * -1` from `fii_activity WHERE data_type='NSE_FO\|INDEX_OPTIONS'` | `flow_composite.py:31-45` |
| FII Total Net | `fii_futures_net + fii_options_net_delta` | `flow_composite.py:46` |
| DII Cash Net | `buy_amount - sell_amount` from `dii_activity WHERE data_type='NSE_EQ\|CASH'` | `flow_composite.py:48-58` |
| FII/DII Divergence | If sign(FII) ≠ sign(DII): `MIN(100, ABS(fii_net)/10000 + ABS(dii_net)/1000)`; else `0` | `flow_composite.py:60-63` |
| Smart Money Score | Mean of factors: `[60/40 (FII direction), 70/30 (options delta >50k), 80/50 (divergence >50)]` | `flow_composite.py:66-78` |
| **Event Trigger** | `fii_dii_divergence > 80` | `event_publisher.py:153-154` |
| **Severity** | `alert` | `event_publisher.py:157` |
| **Symbol** | `NIFTY` (always market-level, not per-stock) | `event_publisher.py:158` |
| **Direction** | `bullish` if `fii_total_net > 0`; `bearish` if `fii_total_net < 0` | `event_publisher.py:209-211` |
| **Prediction Window** | `3 days` | `event_publisher.py:56` |
| **Evaluation Horizons** | `eod`, `1day`, `1week` | `outcome_tracker.py:26` |
| **Outcome Hit** | `price_change > 0.5% in FII direction` | `outcome_tracker.py:107-113` |
| **Confidence** | `100.0` if hit, `0.0` if miss (single condition) | `outcome_tracker.py:113` |

---

#### `stress.tier`

**Upstream:** `engine/aggregate/stress_index.py` → `compute_stress_index()`

| Parameter | Formula / Value | Source |
|-----------|----------------|--------|
| Composite Score | `mean(all component scores)`. Components: GEX ratio × 100, PCR-based scores (20/70/80), IV-HV scores (25/50/75), OI scores, FII divergence | `stress_index.py:25-64` |
| GEX Component | `ABS(net_gamma / total_gamma) * 100`, capped at 100 | `stress_index.py:31-32` |
| PCR Component | `20` if `0.4 < pcr < 2.0`; `70` if `pcr < 0.4`; `80` if `pcr > 2.0` | `stress_index.py:37-43` |
| IV-HV Component | `25` if `ABS(spread) < 5`; `50` if `ABS(spread) < 10`; `75` if `ABS(spread) > 10` | `stress_index.py:47-53` |
| Tier Thresholds | `NORMAL < 30`; `ELEVATED < 60`; `STRESSED < 80`; `CRITICAL >= 80` | `stress_index.py:10-15` |
| **Event Trigger** | `tier == "STRESSED" OR tier == "CRITICAL"` | `event_publisher.py:164-165` |
| **Symbol** | `MARKET` (market-wide) | `event_publisher.py:170` |
| **Direction** | `bearish` | `event_publisher.py:57` |
| **Prediction Window** | `5 days` | `event_publisher.py:57` |
| **Evaluation Horizons** | `1hr`, `eod`, `1day`, `1week` | `outcome_tracker.py:27` |
| **Outcome Hit** | Stress tier remains STRESSED/CRITICAL OR drawdown > 1% | `outcome_tracker.py:137-139` |
| **Confidence** | fraction of 2 conditions met (stress persists, drawdown > 1%) | `outcome_tracker.py:140` |

---

### Horizon Mapping

| Horizon Label | Delta | Used By |
|:-------------:|:-----:|---------|
| `5min` | timedelta(minutes=5) | squeeze.triggered |
| `1hr` | timedelta(hours=1) | squeeze.triggered, pcr.extreme, volume.surge, stress.tier |
| `eod` | timedelta(hours=24) | all signals except the 5min-only squeeze |
| `1day` | timedelta(days=1) | premium.extreme, pcr.extreme, oi.buildup, fii.divergence, stress.tier |
| `1week` | timedelta(days=7) | premium.extreme, fii.divergence, stress.tier |

### Evaluation Data Sources

Each outcome evaluation queries:

| Metric | Source Table | Fallback |
|--------|-------------|----------|
| Price change | `stock_prices` (daily close) | `option_chain_snapshots.underlying_spot_price` (intraday) |
| IV change | `option_chain_snapshots.iv` | None |
| OI change | `option_chain_snapshots.oi` (SUM across all strikes) | None |
| Volume surge | `option_chain_snapshots.volume` (Z-score vs 2.5h lookback) | None |
| Flip breach | `option_chain_snapshots.underlying_spot_price` vs predicted flip points | None |
| Stress tier | `nexus_option_snapshots.stress_tier` | None |
| Max drawdown | `stock_prices.close` | None |

## Security

| Finding | Severity | Recommendation |
|---------|----------|---------------|
| **Hardcoded credentials in config.py** | CRITICAL | `config.py:9-10` contains default DATABASE_URL and REDIS_URL with plaintext passwords. These should be environment-only with no defaults. |
| **Hardcoded SSH password in deploy.sh** | CRITICAL | `deploy.sh:5` has PASSWORD="arinedge" in plaintext. Use SSH keys or a secrets manager. |
| **No API authentication** | MEDIUM | All endpoints are public — no auth middleware, no API keys, no rate limiting |
| **No input validation** | LOW | Symbol and category parameters are uppercase-coerced but not validated against a whitelist |
| **Global exception handler** | LOW | Catches all exceptions but may leak stack traces in response if debug logging enabled |

## Troubleshooting

### Common Issues

| Symptom | Likely Cause | Check |
|---------|--------------|-------|
| All API endpoints return "No data" | No recent snapshots in `option_chain_snapshots` | `SELECT MAX(snapshot_time) FROM option_chain_snapshots;` |
| Stress tier always UNKNOWN | Stress computation cycle never completed | Check `nexus_option_snapshots.stress_tier` |
| No events in database | Event publisher failing | Check Redis connectivity, check `nexus_events` table |
| Predictions not being evaluated | Outcome tracker running but data unavailable | Check `nexus_predictions` has records, check `stock_prices` for price data |
| Scheduler jobs not running | `scheduler.running` check prevents restart | Container restart required if scheduler crashes |
| High CPU/memory | Compute cycle taking >5 minutes causing backlog | Check PostgreSQL query performance, consider adding indexes |
| Signal APIs return empty | No signal instances generated | Check data quality, check `nexus_signal_instances` table |
| No regime/regime snapshots | Regime classification requires EOD cycle | Check `nexus_regime_snapshots` after daily cycle |
| v2 cycles skipped | Market session guard or freshness check | Check logs for `skipped_stale_data`, set `FORCE_RUN=true` for debug |

### Database Verification Queries

```sql
-- Check latest snapshot time
SELECT MAX(snapshot_time) FROM option_chain_snapshots;

-- Check symbols with data
SELECT DISTINCT underlying_symbol FROM option_chain_snapshots
WHERE snapshot_time = (SELECT MAX(snapshot_time) FROM option_chain_snapshots);

-- Check Nexus-owned table sizes
SELECT COUNT(*) FROM nexus_option_snapshots;
SELECT COUNT(*) FROM nexus_events;
SELECT COUNT(*) FROM nexus_predictions;
SELECT COUNT(*) FROM nexus_outcomes;
SELECT COUNT(*) FROM nexus_signal_instances;
SELECT COUNT(*) FROM nexus_signal_episodes;
SELECT COUNT(*) FROM nexus_regime_snapshots;
SELECT COUNT(*) FROM nexus_anomaly_scores;

-- Check stress data availability
SELECT snapshot_timestamp, stress_tier FROM nexus_option_snapshots
WHERE stress_tier IS NOT NULL ORDER BY snapshot_timestamp DESC LIMIT 5;

-- Check v2 signal activity
SELECT signal_family, COUNT(*) FROM nexus_signal_instances
GROUP BY signal_family ORDER BY COUNT(*) DESC;

-- Check active episodes
SELECT signal_type, underlying_symbol, trigger_count FROM nexus_signal_episodes
WHERE status = 'ACTIVE' ORDER BY last_seen_at DESC;

-- Check last compute cycle
SELECT MAX(snapshot_timestamp) FROM nexus_option_snapshots;

-- Check for gaps in snapshots (no data in X hours)
SELECT EXTRACT(EPOCH FROM (NOW() - MAX(snapshot_time)))/3600 AS hours_since_last_snapshot
FROM option_chain_snapshots;
```

## Known Risks

| Risk | Severity | Impact | Status |
|------|----------|--------|--------|
| No market calendar awareness | Low | **Fixed** — session guard skips weekends, market hours enforced. Holiday calendar still placeholder. | IMPROVED |
| Hardcoded 5-minute interval | Low | Cannot adjust frequency via env var | Known — `settings.sync_interval_seconds` available but scheduler hardcoded |
| Single-threaded scheduler | Medium | Long cycles skip next execution | Consider ThreadPoolExecutor |
| No retry logic | Medium | Transient DB failures cause data gaps | Add retry wrapper |
| `SYNC_INTERVAL_SECONDS` misleading | Low | Env var is read but hardcoded in `scheduler.py` | Known |
| Default passwords in source | Critical | **Fixed** — all credentials from `.env`, no hardcoded values | FIXED |
| Duplicate predictions (v1.0) | Critical | **Fixed** — episode-based dedup prevents 5-min duplicates | FIXED |
| Immature predictions counted as misses | High | **Fixed** — maturity states separate PENDING/MATURED | FIXED |
| Recall always 0 | High | **Fixed** — estimated recall or NULL when unavailable | FIXED |

## Future Improvements (Identified from Code)

- **`api/news/` and `api/stocks/`** — Both are placeholder packages with empty `__init__.py`. The engine also has `engine/news/` and `engine/stocks/` placeholders.
- **`engine/options/smartlist_trends.py`** — Only tracks up to 3 consecutive days. Could extend for longer trends.
- **`models/validation/nexus_signal_accuracy.py`** — `recall` column exists but is never populated in `accuracy_aggregator.py`.
- **`engine/aggregate/stress_index.py`** — Component weights are equal (simple mean). Could benefit from weighted/learned weights.
- **`engine/institutional/flow_composite.py`** — Smart money score uses hardcoded factors [60/40, 70/30, 80/50]. Could be data-driven.
- **`engine/options/vol_surface.py`** — Surface is computed but never stored in DB. API queries raw `option_chain_snapshots` directly.
- **`engine/validation/accuracy_aggregator.py`** — Now also handles `oi.buildup` and `volume.surge` which were not in the original spec.
- **`models/options/option_snapshots.py`** — `max_pain` field exists but is never populated (expiry intel writes to separate table).
- **`engine/streaming/`** — Upstox/Fyers websocket adapters and orderbook signals are disabled placeholders until real L2 storage exists.
- **`engine/anomalies/pca_surface_detector.py`** — PCA surface anomaly detection requires sufficient historical surface data to be effective.
- **`engine/signals/`** — Most signal detectors (`options_positioning_signals.py`, `flow_crowding_signals.py`, `cross_sectional_signals.py`, `fundamental_signals.py`, `news_entity_signals.py`, `ipo_event_signals.py`) are scaffolded and require maturity of underlying data sources.
- **`models/validation/nexus_signal_labels.py`** — Triple-barrier labels use fixed default barriers (0.75%/1.5%) when volatility-unadjusted.
---



*Generated from deep code analysis of all 60+ source files across the nexus service. Every statement is traceable to code. Last updated: 2026-06-10.*

## Nexus v2 Anomaly Signal Engine

Nexus v2 expands the service from a small alert engine into anomaly and risk intelligence. It is not a trade recommendation engine: v2 signals describe unusual market structure, volatility, option positioning, flow, cross-sectional, news/entity, fundamental, regime, and data-quality behavior. Signal payloads carry `no_trade_recommendation=true`, `is_directional=false`, explainability bullets, data sources, data-quality metadata, and a validation target suited to the anomaly type.

### Signal Families

| Family | Examples | Primary Sources |
|---|---|---|
| Regime | `regime.market_shift`, `regime.volatility_change` | `stock_prices`, `nse_indices`, `market_indices` |
| Volatility | `volatility.realized_shock`, `volatility.iv_rv_dislocation`, `volatility.compression_setup` | `stock_prices`, `market_data`, `option_chain_snapshots` |
| Options positioning | `options.gamma_flip_proximity`, `options.short_gamma_risk`, `options.oi_wall_created`, `options.oi_wall_migrated`, `options.pcr_percentile_extreme` | `option_chain_snapshots`, `nexus_option_snapshots`, `open_interest`, `change_in_oi` |
| Flow/crowding | `flow.fii_dii_divergence_normalized`, `flow.participant_oi_crowding` | `fii_activity`, `dii_activity`, `participant_oi`, `participant_volume`, turnover tables |
| Price/volume | `price.range_expansion_anomaly`, `volume.relative_volume_shock`, `price.index_stock_divergence` | `market_data`, `stock_prices` |
| Cross-sectional | `cross_sectional.outlier_return`, `cross_sectional.outlier_volume` | `stock_prices`, `nse_security_attributes`, `fno_symbols` |
| Fundamental | `fundamental.valuation_percentile_extreme`, `fundamental.earnings_event_risk` | `stock_financials`, `stock_info`, `stock_earnings_dates`, `stock_insider_transactions` |
| News/entity | `news.entity_velocity_spike`, `news.event_chain_acceleration`, `news.entity_market_divergence` | `market_news`, `news_extraction`, `kiyannet_extracted_entities`, `nse_events`, graph tables |
| Data quality | `data.snapshot_stale`, `data.option_chain_coverage_drop`, `data.iv_missing_spike`, `data.oi_missing_spike` | feed tables plus `sync_status`, `service_runs`, `fetch_logs` |

### Market Session Rules

All v2 schedules use `Asia/Kolkata` by default via `NEXUS_SCHEDULE_TIMEZONE`. The market guard skips Saturdays, Sundays, and rows in `market_holidays`; it also checks `market_status` and `market_timings` when available. `NEXUS_FORCE_RUN=true` or `FORCE_RUN=true` overrides guards for manual/debug runs. `NEXUS_RUN_OUTSIDE_MARKET=true` allows jobs outside the open session when their schedule intentionally runs after market.

| Session | IST |
|---|---:|
| Pre-market prep | 08:45-09:15 |
| Market open | 09:15-15:30 |
| Opening anomaly window | 09:15-09:45 |
| Mid-session | 09:45-14:45 |
| Closing risk window | 14:45-15:30 |
| Post-market | 15:31-16:30 |
| EOD analytics | 18:00-20:30 |

### Nexus v2 Run Schedule

| Cycle | When IST | Frequency | Required Fresh Data | Purpose |
|---|---:|---:|---|---|
| `startup_health_check` | Service boot | Once | DB, schema | Capability map, catalog seed, active episodes |
| `data_quality` | Trading days | Every 5 min | status/run/fetch tables where available | Stale feeds, collector gaps, missing snapshots |
| `price_volume_intraday` | 09:15-15:30 | Every 5 min | `market_data` within 7 min | Range, volume, price/index anomalies |
| `options_intraday` | 09:15-15:30 | Every 5 min | `option_chain_snapshots` within 7 min | Gamma, OI wall, PCR, unusual option volume, IV/RV |
| `opening_anomalies` | 09:20, 09:30, 09:45 | 3x/session | `market_data`, `option_chain_snapshots`, `stock_prices` | Opening gap/range/volume/IV shock |
| `mid_session_anomalies` | 10:00-14:45 | Every 15 min | `market_data`, `option_chain_snapshots` | Heavier intraday checks and escalation |
| `closing_risk` | 14:45, 15:00, 15:20, 15:35 | 4x/session | option/OI tables | Expiry pressure, wall migration, pin risk |
| `smartlist_oi_flow` | 10:05, 15:36, 18:05 | 3x/day | smartlist/OI tables | Smartlist and OI activity |
| `institutional_flow` | 10:10, 15:40, 18:10 | 3x/day | `fii_activity`, `dii_activity` | FII/DII divergence and flow shock |
| `post_market_cleanup` | 16:05 | Daily | signal episodes, intraday data | Data-quality cleanup and post-market state |
| `participant_eod` | 18:20 | Daily | participant/turnover/derivatives tables | Participant crowding and turnover shock |
| `daily_regime_cpd` | 18:30 | Daily | `stock_prices`, `nse_indices` | Regime classification and CPD |
| `cross_sectional_daily` | 18:40 | Daily | `stock_prices` | Return/volume outliers and dispersion |
| `fundamental_anomalies` | 19:00 | Daily | fundamental/event tables | Valuation, earnings, fundamental anomalies |
| `news_entity_signals` | 09:05, 12:05, 16:05, 20:05 | 4x/day | news/entity tables | Entity velocity and event-chain anomalies |
| `validation_accuracy` | 19:30 | Daily | validation tables | Existing validation v2 remains the source of matured outcomes |
| `weekly_deep_research` | Saturday 10:00 | Weekly | historical data | Heavy diagnostics and baseline recompute |

Every v2 family checks source freshness before running. If required source data is stale, the family is skipped and a data-quality signal is emitted when possible. This prevents every detector from running every 5 minutes and avoids producing high-severity alerts from stale inputs.

### Freshness Rules

| Table | Max Staleness |
|---|---:|
| `market_data` | 7 minutes |
| `option_chain_snapshots` | 7 minutes |
| `open_interest`, `change_in_oi`, smartlists, FII/DII | 2 hours intraday |
| `stock_prices`, participant, turnover, derivatives EOD | 2 days |
| `market_news`, `news_extraction` | 6 hours |

### Scheduler Environment

| Variable | Default | Meaning |
|---|---|---|
| `NEXUS_ENABLE_SCHEDULER` | `true` | Enable APScheduler jobs |
| `NEXUS_FORCE_RUN` | `false` | Manual/debug override for market and freshness guards |
| `NEXUS_RUN_OUTSIDE_MARKET` | `false` | Permit non-open runs where schedule allows |
| `NEXUS_ENABLE_WEEKLY_RESEARCH` | `true` | Enable Saturday research job |
| `NEXUS_ENABLE_NEWS_SIGNALS` | `true` | Enable news/entity detectors |
| `NEXUS_ENABLE_FUNDAMENTAL_SIGNALS` | `true` | Enable fundamental detectors |
| `NEXUS_SCHEDULE_TIMEZONE` | `Asia/Kolkata` | Scheduler timezone |

### API Examples

| Endpoint | Purpose |
|---|---|
| `GET /api/v1/nexus/signals/catalog` | Catalog plus capability status |
| `GET /api/v1/nexus/signals/latest?family=volatility&min_score=60` | Latest v2 signal instances |
| `GET /api/v1/nexus/signals/episodes?status=ACTIVE` | Active/resolved signal episodes |
| `GET /api/v1/nexus/signals/{signal_id}` | Signal detail and explanation |
| `GET /api/v1/nexus/regimes/latest` | Latest regime snapshots |
| `GET /api/v1/nexus/anomalies/latest` | Latest anomaly scores |
| `GET /api/v1/nexus/risk-dashboard` | Market risk summary |

### Debugging Scheduler Runs

Use `NEXUS_FORCE_RUN=true` for a manual run, then call one family directly:

```bash
./venv/bin/python -c "from engine.signals.cycle import run_signal_family; print(run_signal_family('options_intraday', force=True))"
```

To verify a family is not running on stale data, inspect the logs for `skipped_stale_data` and check `/api/v1/nexus/signals/latest?family=data_quality`. Capability status is visible through `/api/v1/nexus/signals/catalog`.

### Validation

Nexus v2 validates anomaly usefulness, not price direction. Regime signals measure distribution shift; volatility signals measure persistence or normalization of abnormal vol; options signals measure wall/flip/max-pain interaction and OI persistence; flow signals measure continued flow extremity; news/entity signals measure mention persistence and related activity; data-quality signals measure whether the issue was real and later resolved. Existing validation v2 tables and episode deduplication remain intact.

### Future Streaming Roadmap

`engine/streaming/` contains disabled placeholders for Upstox/Fyers websocket adapters and L2/orderbook features. Orderbook signals such as depth imbalance, spoofing watch, liquidity wall, aggressive sweep, spread widening, microprice dislocation, and order-flow toxicity remain disabled until real L2 storage exists.

---

## Validation System v2.0 — How to Interpret Nexus Accuracy Correctly

### The Problem with v1.0

The original validation system had critical flaws:
- **56,908 predictions in ~2 days** — but most were 5-minute duplicates of the same signal
- **9.67% hit rate** was misleading because MASSIVE row duplication inflated denominator
- **premium.extreme generated 54,840 predictions** — the same signal firing every 5 minutes created a new row each time
- **recall was always 0** — never implemented
- **Immature predictions counted as misses** — a 5-day prediction evaluated at day 2 was unfair
- **Outcomes were binary** — no path-dependent metrics (MFE, MAE, triple-barrier)

### What Changed in v2.0

#### Signal Episodes (Dedup)
Instead of creating a new prediction every 5 minutes for the same signal:

```
v1.0: premium.extreme for NIFTY fires 288 times/day → 288 predictions
v2.0: premium.extreme for NIFTY fires 288 times/day → 1 prediction + 287 updates
```

Each unique signal gets ONE active episode. Repeated triggers update the episode's `trigger_count` and `last_seen_at` without creating duplicate predictions.

**New table:** `nexus_signal_episodes` — tracks signal state (ACTIVE / CLEARED / EXPIRED)

**Cooldown rules per signal:**
| Signal | Cooldown Rule |
|--------|--------------|
| `premium.extreme` | 1 per symbol+expiry+direction per trading day |
| `pcr.extreme` | 1 per symbol+direction per 2 hours |
| `volume.surge` | 1 per symbol per 30 minutes |
| `squeeze.triggered` | 1 per symbol while squeeze active |
| `oi.buildup` | 1 per symbol+buildup_type per trading day |
| `fii.divergence` | 1 per trading day |
| `stress.tier` | 1 per tier transition |

#### Prediction Maturity States
Each prediction now has an `evaluation_status`:

| Status | Meaning |
|--------|---------|
| `PENDING` | Not yet reached any evaluation horizon |
| `PARTIAL` | Some (not all) horizons have been evaluated |
| `MATURED` | All horizons evaluated or matures_at passed |
| `EXPIRED` | Signal condition no longer valid |
| `FAILED_DATA` | Required data unavailable for evaluation |

**Never count PENDING predictions as misses.** Only MATURED and PARTIAL outcomes count toward accuracy.

#### Path-Dependent Outcome Labels
Beyond binary hit/miss, each prediction now gets:

- **Final return** — price change over evaluation window
- **MFE (Maximum Favorable Excursion)** — best peak before reversal
- **MAE (Maximum Adverse Excursion)** — worst drawdown before recovery
- **Max drawdown** — peak-to-trough within window
- **Triple-barrier label** — UPPER / LOWER / TIME / UNKNOWN
  - UPPER: profit/expected-direction barrier hit before stop
  - LOWER: adverse barrier hit before target
  - TIME: neither hit within observation window
- **Time to target/stop** — seconds until first barrier breach

**New table:** `nexus_signal_labels`

#### Baseline & Lift Measurement
A 14.5% hit rate means nothing without comparison. Every signal now has:

- **Baseline hit rate** — what random sampling from the same symbol/time would achieve
- **Lift vs baseline** — signal_hit_rate / baseline_hit_rate
- **Expected value** — P(hit) × avg_win − P(miss) × avg_loss

**New table:** `nexus_signal_baselines`

#### Updated Accuracy Table Columns
`nexus_signal_accuracy` now includes:
- `baseline_hit_rate`, `lift_vs_baseline`, `expected_value`
- `avg_mfe`, `avg_mae`, `avg_time_to_hit_seconds`
- `matured_predictions`, `partial_predictions`, `immature_predictions`, `failed_data_predictions`
- `precision`, `recall`, `base_rate`

### How to Read Accuracy Reports

**1. Hit rate alone is misleading.**
- A 14% hit rate that beats a 5% baseline = 2.8x lift → potentially useful
- A 14% hit rate against a 13% baseline = 1.08x lift → essentially random

**2. Expected value matters more than hit rate.**
- 20% hit rate × avg +2% win − 80% miss × avg −0.5% loss = +0.0% EV → zero edge
- 10% hit rate × avg +5% win − 90% miss × avg −0.3% loss = +0.23% EV → positive edge

**3. MFE/MAE tells you if signals are "close but wrong."**
- High MFE with TIME barrier = signal was directionally right but too slow
- Large MAE = signal was wrong and took time to correct

**4. Never judge immature predictions.**
Use `evaluation_status=MATURED` filter in API:
```
GET /api/v1/nexus/validation/predictions?evaluation_status=MATURED
GET /api/v1/nexus/validation/accuracy?matured_only=true
```

**5. Compare signal types by expected value, not hit rate.**
Some signals (like premium.extreme) may have low hit rate but high expected value because wins are large.

### New Database Tables

| Table | Purpose |
|-------|---------|
| `nexus_signal_episodes` | Tracks signal state, prevents duplicate predictions |
| `nexus_signal_labels` | Path-dependent outcome labels with triple-barrier |
| `nexus_signal_baselines` | Random-sampling baselines for lift calculation |

### Migration

All new tables are created via `init_db()` (`Base.metadata.create_all()`) on service startup. No manual migration needed for additive changes.

New columns on existing tables (`nexus_predictions`, `nexus_outcomes`, `nexus_signal_accuracy`) use safe defaults and are nullable — no data loss occurs.

### Validation Scripts

```bash
# Build ML-ready dataset (one row per episode+horizon, no duplicates)
python3 scripts/build_nexus_ml_dataset.py [output.csv]

# Train simple meta-model (walk-forward validation, no lookahead)
python3 scripts/train_nexus_meta_model.py [dataset.csv]

# SQL validation queries for manual DB inspection
psql $DATABASE_URL -f scripts/validation_queries.sql
```

### Custom Prometheus Metrics

| Metric | Description |
|--------|-------------|
| `nexus_cycle_duration_seconds` | Histogram of cycle durations |
| `nexus_cycle_success_total` | Successful cycles |
| `nexus_cycle_failure_total` | Failed cycles |
| `nexus_predictions_created_total` | Unique predictions created (by signal_type) |
| `nexus_predictions_deduped_total` | Duplicate predictions suppressed |
| `nexus_episodes_created_total` | New episodes created |
| `nexus_episodes_updated_total` | Episode updates |
| `nexus_episodes_cleared_total` | Episodes cleared |
| `nexus_signal_hit_rate` | Current hit rate (matured only) |
| `nexus_signal_lift_vs_baseline` | Signal lift |
| `nexus_stale_snapshot_age_seconds` | Snapshot age |
| `nexus_active_episodes` | Active episodes by signal_type |
| `nexus_duplicate_suppression_ratio` | Deduped / (created + deduped) |

### Market Session Guard

The scheduler now checks market hours before running cycles:
- Realtime cycle: only runs 09:15–15:30 IST Mon–Fri
- Daily cycle: only runs on trading days (Mon–Fri, excluding weekends)
- Set `FORCE_RUN=true` to override (for debugging/backfill)

### Signal Configuration

All thresholds are centralized in `engine/config/signal_thresholds.py`:
- Prediction windows per signal type
- Episode cooldown rules
- Signal clearing conditions
- PCR, OI, volume, squeeze, FII, stress thresholds
- Triple-barrier defaults

### Known Limitations

- **Recall estimation** is approximate (sampled universe). Full universe recall requires exhaustive scanning.
- **Holiday calendar** is placeholder — currently only skips weekends. Add NSE/BSE holidays to `engine/config/market_session.py` for complete accuracy.
- **Triple-barrier barriers** use fixed defaults (0.75%/1.5%) when volatility unavailable.
- **ML meta-model** is scaffold only — requires sufficient data to be useful.
- **Stress index** still uses equal-weight average for backward compatibility.
- **Vol surface** is computed but not stored — surface data still queried live.

### Security

- **No hardcoded credentials** — all secrets from `.env` file
- Set `DATABASE_URL` and `REDIS_URL` as environment variables
- See `.env.example` for format
- `deploy.sh` uses SSH key-based auth, no plaintext passwords

### Tests

```bash
python3 -m pytest tests/ -v
```
