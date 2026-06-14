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
| `/options` | Options | Option chain analysis, Greeks, GEX, max pain |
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
- **Option Chain Analysis** — Full chain with OI, volume, IV, Greeks, GEX profile, max pain
- **Stock Explorer** — Search 2100+ NSE equities, interactive price charts (1M-5Y), quarterly/annual financials, balance sheet, cash flow, key ratios, shareholding pattern
- **News Feed** — Paginated market news with LLM-summarized articles, filterable by source/author/date
- **Knowledge Graph** — Entity relationship visualization from news extraction pipeline
- **Auth** — JWT-based with email verification, password reset

## Tech Stack

- **Framework:** Angular 21.2 (standalone components)
- **Styling:** Custom CSS (Coinbase-inspired design system)
- **Charts:** Lightweight Charts (TradingView), custom D3 visualizations
- **Build:** Angular CLI (Vitest for unit tests)
- **Deployment:** Docker + nginx (static SPA served via `nginx:alpine`)
- **Infrastructure:** Docker container on 156.67.27.164:3000

## Development

```bash
ng serve
# Opens at http://localhost:4200
```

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
