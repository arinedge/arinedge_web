# ArinEdge Frontend

Main user-facing SPA for [arinedge.com](https://arinedge.com) / [portal.arinedge.com](https://portal.arinedge.com) — an institutional-grade quantitative trading analytics platform for Indian F&O traders. Built with Angular 21.2.

## Architecture

```
Frontend SPA :4200 / :3000
     │
     ├── data.arinedge.com/api/v1/*  →  Backend API
     ├── ws://data.arinedge.com/api/v1/market/ws  →  Live market WebSocket
     └── Static assets served via nginx
```

## Routes

| Path | Page | Description |
|---|---|---|
| `/` | Dashboard | Market summary, F&O overview, live indices |
| `/market` | Market | Real-time market data, index snapshots |
| `/options` | Options | Options intelligence workspace: Chain, OI, Surface, Gamma, Calendar, Flow, Walls, Risk Radar, Strategy Lab |
| `/fno` | F&O | Futures & Options explorer |
| `/stocks` | Stocks | Stock screener, search, fundamentals |
| `/stock/:symbol` | Stock Detail | Price charts, financials, ratios, holders |
| `/news` | News | Market news feed with LLM-generated summaries |
| `/graph` | Knowledge Graph | Entity relationship visualization |
| `/analytics` | Analytics | Advanced quantitative analytics |
| `/portfolio` | Portfolio | User portfolio tracking |
| `/watchlist` | Watchlist | User watchlist management |
| `/alerts` | Alerts | Price/event-based alert configuration |
| `/signals` | Signals | Trading signals from AI models |
| `/waitlist` | Waitlist | Join waitlist, referral tracking |
| `/login` | Login | JWT-based authentication |
| `/signup` | Signup | Account creation + email verification |
| `/forgot-password` | Password Reset | Forgot/reset password flow |
| `/profile` | Profile | User profile & settings |
| `/settings` | Settings | Account preferences |
| `/help` | Help | Documentation & support |
| `/about` | About | Platform information |

## Key Features

- **Live Market Data** — WebSocket connection for real-time index ticks
- **Options Intelligence Workspace** — Control deck, upgraded chain, OI concentration, IV surface/skew, gamma/delta exposure proxies, expiry calendar, wall ladder, risk radar, and strategy lab
- **Stock Explorer** — Search 2100+ NSE equities, interactive price charts (1M-5Y), quarterly/annual financials, balance sheet, cash flow, key ratios, shareholding pattern
- **News Feed** — Paginated market news with LLM-summarized articles, filterable by source/author/date
- **Knowledge Graph** — Entity relationship visualization from news extraction pipeline
- **Auth** — JWT-based with email verification, password reset

## Tech Stack

- **Framework:** Angular 21.2 (standalone components)
- **Styling:** Custom CSS (Coinbase-inspired design system)
- **Charts:** ECharts/`ngx-echarts`, Lightweight Charts (TradingView), route-scoped SVG/CSS visuals where faster to ship
- **Build:** Angular CLI (Vitest for unit tests)
- **Deployment:** Docker + nginx (static SPA served via `nginx:alpine`)
- **Infrastructure:** Docker container on 156.67.27.164:3000

## Development

```bash
ng serve
# Opens at http://localhost:4200
```

## Options Workspace Notes

- The routed Options implementation lives in:
  - `src/app/pages/options/options-page.component.ts`
  - `src/app/pages/options/options-page.component.html`
  - `src/app/pages/options/options-page.component.scss`
- Existing frontend/API fields reused on the page:
  - symbol
  - expiry
  - spot / underlying price
  - strike
  - CE/PE LTP
  - CE/PE bid / ask
  - CE/PE OI
  - CE/PE OI change
  - CE/PE volume
  - CE/PE IV
  - CE/PE delta / gamma / theta / vega when available
  - expiry list
  - DTE
  - lot size
- Current empty-state dependencies for deeper analytics:
  - intraday option-chain snapshots for Flow / PCR path / IV trend / wall history
  - IV history for IV rank / percentile
  - margin API for strategy margin and funds-needed panels
  - event-risk/news calendar integration

## Build

```bash
ng build --configuration production
# Output: dist/frontend/browser/
```

## Deployment

```bash
# From research/deploy/
bash deploy-frontend.sh
# Builds locally, SSHs to server, builds Docker container, runs on port 3000
```
