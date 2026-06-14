# Arinedge — Complete Platform Overview

> **Generated:** June 3, 2026  
> **Project:** Arinedge (v2 Landing Site)  
> **Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, static export  
> **Data API:** `https://data.arinedge.com`  
> **Live URL:** `https://arinedge.com`

---

## Table of Contents

1. [What Is Arinedge?](#1-what-is-arinedge)
2. [Platform Architecture](#2-platform-architecture)
3. [Site Structure & Pages](#3-site-structure--pages)
4. [Core Product Features](#4-core-product-features)
5. [News Summary Feature](#5-news-summary-feature)
6. [Stock Summary / Analysis Feature](#6-stock-summary--analysis-feature)
7. [Market Summary (FII/DII Data) Feature](#7-market-summary-fiidii-data-feature)
8. [Blog & Educational Content](#8-blog--educational-content)
9. [Educational Hub (Learn)](#9-educational-hub-learn)
10. [Options Trading Hub](#10-options-trading-hub)
11. [F&O Glossary](#11-fo-glossary)
12. [Trading Tools & Calculators](#12-trading-tools--calculators)
13. [Sector Pages](#13-sector-pages)
14. [Options Strategies Encyclopedia](#14-options-strategies-encyclopedia)
15. [Index Pages (Nifty / Bank Nifty / Finnifty / Midcap)](#15-index-pages)
16. [Contract Specifications & Expiry Calendar](#16-contract-specifications--expiry-calendar)
17. [Additional Pages](#17-additional-pages)
18. [Data Layer](#18-data-layer)
19. [SEO & Structured Data Strategy](#19-seo--structured-data-strategy)
20. [Component Library](#20-component-library)
21. [Utility Library](#21-utility-library)
22. [Configuration & Build](#22-configuration--build)
23. [Monetization & Pricing](#23-monetization--pricing)
24. [Future Platform Modules (described on site, not yet live)](#24-future-platform-modules-described-on-site-not-yet-live)

---

## 1. What Is Arinedge?

Arinedge is an **institutional-grade quantitative trading analytics platform** built specifically for **Indian F&O (Futures & Options) traders**. It is NOT a trading platform or a signal service — it provides **data, analytics, and risk management infrastructure** without buy/sell signals or financial advice.

**Tagline:** *"Your P&L is lying to you."*

The platform targets the information asymmetry between retail traders and institutions — while retail traders trade alongside hedge funds and proprietary desks, they lack the data infrastructure and risk analytics that institutions take for granted. Arinedge aims to close that gap.

### Key Differentiators

| Attribute | Description |
|-----------|-------------|
| **Built for India** | Calibrated for NSE/BSE market microstructure, Indian regulatory framework (SEBI, STT, GST), and Indian expiry cycles. Not retrofitted from global markets. |
| **Institutional-Grade** | VaR/PCA portfolio balancing, Hawkes process anomaly detection, Hidden Markov Model regime classification, SABR/SVI volatility surface modeling. |
| **No Signals** | Explicitly NOT a signal service. No buy/sell recommendations. Data and analytics only. |
| **Cost Transparency** | Tracks every paisa: STT, brokerage, exchange fees, GST, SEBI charges, stamp duty, bid-ask spread, and slippage. |
| **Multi-Language** | Ingests news from 50+ Indian sources including English, Hindi, and regional vernacular. |

---

## 2. Platform Architecture

### Technology Stack

```
Framework:  Next.js 16.2.6 (App Router)
UI Library: React 19.2.4
Language:   TypeScript 5.x
Styling:    Tailwind CSS v4 (with @import "tailwindcss")
Build:      Static Export (output: "export")
Fonts:      Inter (sans-serif), JetBrains Mono (monospace)
Charts:     Chart.js 4.5.1, lightweight-charts 5.2.0
Animation:  framer-motion 12.38.0 (available but sparingly used)
Math:       KaTeX 0.16.46 (for blog content)
Icons:      FontAwesome 7.x
```

### Project Structure

```
arinedge-v2/
├── src/
│   ├── app/           # Next.js App Router pages & layouts
│   ├── components/    # 70 reusable React components
│   ├── lib/           # Utility libraries (13 files)
│   ├── data/          # Static JSON data files
│   └── types/         # TypeScript type definitions
├── public/            # Static assets (favicon, og-image, sitemap, robots.txt)
├── scripts/           # Sitemap generator
├── docs/              # Documentation
└── .superpowers/      # Superpowers skills
```

### Data Flow

The site is a **static export** with client-side data fetching:

1. **Static Generation (SSG):** Most pages are pre-rendered at build time using `generateStaticParams()`
2. **Client-Side Fetching:** Dynamic data (market summary, news summary, stock details) fetched from `https://data.arinedge.com` on the client side
3. **Static Data:** Stock lists (`securities.json` with 2000+ stocks, `index.json` with 75+ F&O stocks), news articles (`data.json` with 50+ articles), blog posts (`data.json`), news summaries (`news-summary-june-1-2026.json`)

---

## 3. Site Structure & Pages

### Complete Route Map

| Route | Type | Description |
|-------|------|-------------|
| `/` | Static | Landing page — Hero, features, pricing, waitlist |
| `/about` | Static | Company info, mission, team, platform overview |
| `/blog` | Static | Blog listing with category filter |
| `/blog/[slug]` | SSG | 22+ in-depth blog articles |
| `/contact` | Static | Contact form |
| `/contract-specs` | Static | Complete NSE F&O contract specs |
| `/data` | Static | Data reports (static text) |
| `/data/report` | Static | Individual data report pages |
| `/expiry-calendar` | Static | NSE F&O expiry dates 2026 |
| `/faq/[cluster]` | SSG | FAQ cluster pages |
| `/glossary` | Static | 75+ F&O trading terms explained |
| `/indices/[slug]` | SSG | Index detail pages (Nifty, Bank Nifty, Finnifty, Midcap) |
| `/indices/[slug]/option-chain` | SSG | Individual index option chain pages |
| `/learn` | Static | Educational hub with curated learning path |
| `/market-summary` | Client | FII/DII data, category turnover, participant OI |
| `/methodology` | Static | Data methodology and sources |
| `/news` | Client/SSR | Daily AI-generated market news summary |
| `/news/[slug]` | SSG | Individual news article detail |
| `/news/summary` | Redirect | Redirects to `/news` |
| `/not-found` | Static | Custom 404 page |
| `/options` | Static | Options Trading Hub topic cluster page |
| `/options/greeks/[greek]` | SSG | Individual Greek pages (delta, gamma, theta, vega, rho) |
| `/privacy-policy` | Static | Privacy policy |
| `/sector/[slug]` | SSG | 16 sector F&O stock pages |
| `/stocks` | Client | 2000+ NSE stock search/screener |
| `/stocks/[symbol]` | Client | Individual stock analysis page |
| `/strategies/[slug]` | SSG | 11 options strategy pages |
| `/terms-of-service` | Static | Terms of service |
| `/tools/[slug]` | SSG | 5 free F&O calculator tools |
| `/compare` | Static | Comparison pages (under construction) |

---

## 4. Core Product Features

### 4.1 KiyanNet — Event Chain Intelligence

The flagship intelligence engine. KiyanNet ingests news from **50+ sources** (national, regional, vernacular) and builds a live knowledge graph mapping how events ripple through the market.

**Capabilities:**
- Multi-hop consequence mapping — links policy changes → sector impact → stock moves
- Butterfly effect detection — identifies distant, non-obvious connections
- Historical pattern matching — predicts impact chains based on similar past events
- Covers sectors: Auto, BFSI, FMCG, Pharma, IT, Infra, and beyond
- Reads English, Hindi, and regional sources — catches monsoon updates, teji-mandi commentary, election triggers

### 4.2 Nexus — Real-Time Anomaly Detection

Monitors **200+ instruments** across four intelligence layers:

| Layer | What It Tracks |
|-------|----------------|
| **Liquidity Crisis Detection** | Order book depth, bid-ask spread widening, volume anomalies |
| **Contagion Path Tracking** | Cross-instrument correlation breaks, sector spillover |
| **Market Psychology Scanner** | Sentiment shifts, fear/greed indicators, social media signals |
| **Options Intelligence** | IV surface shifts, OI concentration changes, PCR analysis |

The **NEXUS Score** (0-100) is computed from 50+ indicators and delivered via a four-tier alert hierarchy:
- **Yellow:** Minor anomaly — monitor
- **Orange:** Moderate risk — prepare
- **Red:** High risk — take action
- **Black:** Critical — emergency

### 4.3 Market Radar — Market Microstructure

Decodes market microstructure in real-time across 200+ instruments:
- Order book pressure analysis
- Hidden liquidity detection
- Spoofing pattern identification
- Spread analytics
- Liquidity event detection
- True supply-demand imbalance as it forms

### 4.4 Quant Core — Regime Detection & Conviction Scoring

Uses a **six-state Hidden Markov Model** to read market regime changes in real-time:
- **Regime Detection:** Trending, ranging, volatile — identified automatically
- **Momentum Analysis:** Scores momentum quality across timeframes
- **Volatility Forecasting:** Directional prediction using advanced models
- **Conviction Score:** Single 0-100 score distilling all signals

### 4.5 Options Terminal — Complete Options Workstation

Every strike, every expiry, every Greek — updated every 15 seconds:
- Real-time option chain
- Full Greeks: delta, gamma, theta, vega, vanna, charm, speed
- 3D IV surface (SABR/SVI models)
- Gamma exposure tracking with flip point alerts
- Max pain calculation
- Put-call walls identification
- Pin probability for weekly and 0DTE expiries

### 4.6 Balancer — Portfolio Risk Management

- **VaR / CVaR Analytics:** Value-at-Risk and Conditional VaR
- **PCA Risk Decomposition:** Principal Component Analysis
- **Correlation Heatmap:** Real-time correlation matrix
- **Hedge Optimizer:** Optimal hedge ratio calculation
- **Correlation Detector:** Warns when hedges stop working

### 4.7 Screener — Multi-Factor Stock Screener

- **VCP Pattern Scanner:** Volatility Contraction Pattern detection with real-time alerts
- **Hawkes Process Engine:** Identifies stocks likely to move together (contagion clustering)
- **Abnormal Volume Scans:** Smart money footprint detection
- **Custom Multi-Factor Scans:** Fundamental, technical, or statistical

### 4.8 Backtest Engine — Strategy Testing & Simulation

- Multi-variable strategy optimization
- Options backtesting with full Greeks tracking
- Realistic slippage via Almgren-Chriss model
- Market impact simulation
- Order book dynamics
- All regulatory costs included: STT, GST, exchange fees, SEBI charges
- Equity/ETF historical simulation
- Cross-asset portfolio backtesting
- Paper trading with live market conditions

### 4.9 Analytics — Performance Attribution

- **P&L Reporting:** True net P&L after all hidden costs
- **Execution Cost Analysis:** Bid-ask spread tracking, slippage analysis
- **Performance Attribution:** Skill vs luck, edge vs exposure
- **Risk-Adjusted Metrics:** Sharpe ratio, Sortino ratio, Calmar ratio, max drawdown
- **Equity Curves:** Visual performance tracking

### 4.10 Research Intelligence

- **Financial Forensics:** Deep-dive financial analysis
- **Multi-Bagger Discovery:** Growth stock identification
- **Fraud Detection:** Red flag identification
- **Investigation Workflow:** Structured research process

---

## 5. News Summary Feature

### Overview

The `/news` page displays a **daily AI-generated market summary** — an automated news aggregation and analysis system that produces comprehensive market briefs. It is one of the most sophisticated features on the site.

### Data Source

Fetched from: `GET https://data.arinedge.com/api/news/summary`

Optional query parameter: `?report_date=YYYY-MM-DD` for historical summaries.

Revalidation: Every 15 minutes (`revalidate: 900`).

### Summary Structure (JSON)

The API returns a `RawResponse` object containing:

| Field | Description |
|-------|-------------|
| `report_date` | Date of the report |
| `market_session` | "pre-market" or "post-market" |
| `article_count` | Number of articles analyzed |
| `generated_at` | Timestamp of generation |
| `summary` | Rich structured summary object (see below) |
| `history` | Array of `{report_date, title}` for historical navigation |

### Summary Object Fields

| Field | Description |
|-------|-------------|
| `metadata.publish_timestamp` | ISO timestamp |
| `metadata.report_date` | Report date string |
| `metadata.market_session` | Session identifier |
| `metadata.data_quality_score` | 0-100 quality score |
| `metadata.primary_keyword` | Main SEO keyword |
| `metadata.secondary_keywords` | Array of related keywords |
| `headline_options.primary_seo` | SEO-optimized headline array |
| `headline_options.long_form` | Longer headline alternatives |
| `market_sentiment.label` | Bullish/Bearish/Neutral label |
| `market_sentiment.score` | Numerical sentiment score |
| `key_takeaways` | Array of key points |
| `top_stocks` | Stocks in focus: ticker, name, action, rationale |
| `top_sectors` | Sector watch: name, direction, drivers |
| `bullish_developments` | Array of positive developments |
| `bearish_risks` | Array of negative risks |
| `institutional_activity` | FII/DII activity summary |
| `macro_analysis` | Domestic and global macro |
| `global_impact` | Global market impact analysis |
| `schema_jsonld` | Pre-generated structured data |

### Page Rendering

The `MarketNewsClient` component renders a comprehensive news dashboard:

1. **Breadcrumb** — Home > Market Summary
2. **Hero Header** — Session badge (Pre/Post Market), date, sentiment indicator (green/red), SEO headline
3. **Key Takeaways** — First takeaway displayed below headline
4. **Quick Stats Bar** — 6 KPI boxes (Nifty, Sensex, FPI, Crude, PMI, featured stock)
5. **Market Snapshot** — Two-column layout with market summary + key levels
6. **Bullish/Bearish Split** — Two-column layout with colored indicators
7. **Top Stories** — 4-story grid with category, headline, summary
8. **Stocks in Focus** — 8 stocks with ticker, name, rationale
9. **Sector Watch** — Sectors with direction indicator (green/red/orange dots) and drivers
10. **Institutional Activity + Macro + Global** — 3-column layout
11. **Investor Takeaways** — Numbered list of action items
12. **Market Timeline** — Chronological event timeline with importance indicators
13. **Historical Summaries** — Button grid for browsing past summaries
14. **Trending Topics** — Tag cloud
15. **Related Reading** — Links to blog articles

### Dynamic Metadata

The page dynamically generates SEO metadata from the API response:
- Title from primary SEO headline
- Description from key takeaways (with smart truncation)
- OpenGraph tags with article type and publish time
- Twitter card tags
- News keywords for Google News
- Article schema with JSON-LD

### Local News Article Data

The site also includes a static `data.json` file with 50+ individual news articles from:
- **CNBC TV18** (primary source)
- **NDTV Profit**
- **Times of India**

Each article has: id, slug, title, description, author, category, image_url, source_name, source_url, published_at, created_at.

Individual article pages at `/news/[slug]` show:
- Full article with image
- Source attribution
- Related articles from same category
- Related blog posts (cross-referenced via category mapping)
- "Read Original" link

---

## 6. Stock Summary / Analysis Feature

### Overview

Every NSE-listed stock (2000+) has a dedicated analysis page at `/stocks/[symbol]`. This is the most data-rich feature on the site.

### Data Sources

- **Static:** `data/stocks/securities.json` (2000+ NSE stocks with symbol + name)
- **Static:** `data/stocks/index.json` (75+ F&O stocks with detailed specs: lot size, tick size, expiry, sector)
- **Live API:** Fetched from `https://data.arinedge.com` on the client side

### Stock Detail Page (`StockPageClient`)

The stock analysis page renders a comprehensive dashboard with multiple sections:

#### A. StockHeader
- Company name, symbol
- Current price, change, change percentage
- Day range, 52-week range
- Market cap

#### B. StockScorecard
- 8-dimension scoring system:
  - Valuation Score
  - Growth Score
  - Profitability Score
  - Financial Strength Score
  - Risk Score
  - Momentum Score
  - Dividend Score
  - Market Position Score
- Overall score (0-100) with rating: Excellent (80+), Good (65+), Average (50+), Below Avg (35+), High Risk (<35)

#### C. QuickInsightsGrid
- Key metrics at a glance with color-coded interpretation

#### D. AIAnalysisSection
- AI-generated analysis cards with:
  - Fundamental strengths/weaknesses
  - Risk factors
  - Growth drivers
  - Competitive position

#### E. ValuationGrid
- P/E (trailing & forward)
- P/B ratio
- P/S ratio
- EV/Revenue
- PEG ratio
- Color-coded: favorable green, neutral orange, unfavorable red

#### F. BullBearSection
- Bullish arguments with confidence level (high/medium/low)
- Bearish arguments with confidence level (high/medium/low)
- Generated from fundamental data

#### G. OpportunitiesRisks
- Opportunities: with severity rating (low/medium/high)
- Red Flags: with severity rating (low/medium/high)
- Based on financial health and valuation

#### H. ChartsSection
- Price history chart using lightweight-charts
- Volume overlay
- Timeframe selection

#### I. FinancialHealthDashboard
- Financial KPIs with period-over-period change
- Current ratio, debt-to-equity, operating cashflow trends

#### J. FinancialStatements
- Pivot table view of financial data
- Income statement: Revenue, Net Income, EPS, etc.
- Balance sheet: Assets, Liabilities, Equity
- Cash flow: Operating, Investing, Financing
- Period-over-period comparison

#### K. SmartInsights
- Natural language insights generated from fundamental data
- Categorized by: Growth, Profitability, Valuation, Financial Health, Cash Flow, Risk, Technical, Ownership, Income, Analyst Views, Earnings
- Each insight has type: positive/negative/neutral

#### L. PeerComparison
- Compare valuation and performance metrics with sector peers

#### M. StockFAQSection
- Stock-specific FAQ (e.g., lot size, expiry, sector details)

### Scoring Engine (`lib/stock-metrics.ts`)

The scoring engine implements a comprehensive fundamental analysis system:

| Score Component | Factors | Weighting |
|----------------|---------|-----------|
| **Valuation** | P/E, P/B, Forward P/E discount | P/E < 10 (+25), P/E 10-15 (+15), P/B < 1.5 (+15) |
| **Growth** | Revenue growth, Earnings growth, Quarterly growth | Revenue > 20% (+25), Earnings > 20% (+20) |
| **Profitability** | ROE, ROA, Profit margins, Operating margins | ROE > 18% (+20), ROA > 5% (+10) |
| **Financial Strength** | Current ratio, Debt/Equity, Cash/Debt | D/E < 0.5 (+15), Current ratio > 1.5 (+15) |
| **Risk** | Beta, Governance risk, Debt/Equity | Beta < 0.5 (+15), Low governance risk (+10) |
| **Momentum** | 52-week return, Price vs SMAs | 52wk > 50% (+25), Above 50-day SMA (+10) |
| **Dividend** | Yield, Payout ratio | Yield > 3% (+25), Payout 30-60% (+10) |
| **Market Position** | Market cap, Employee count | Market cap > 5T (+25), > 1T (+15) |

### Smart Insight Generation

The `generateDerivedInsights()` function produces 20+ natural language insights per stock:

- Revenue CAGR analysis
- Net income trend
- Book value growth
- Debt trend
- Price vs Book Value premium/discount
- 52-week high/low proximity
- Forward P/E vs Trailing P/E comparison
- ROE vs P/E ratio analysis
- Dividend yield commentary
- Price/Sales ratio
- Enterprise value vs Market cap
- Free cash flow YoY change
- FCF yield
- EPS growth
- Promoter/Insider holding analysis
- Institutional holding analysis
- Beta interpretation
- Analyst consensus and target price
- Price vs 50-day SMA
- Price vs 200-day SMA
- Operating cash flow trend
- Total revenue growth (absolute)

### Bull/Bear Generation

The `generateBullBear()` function creates structured bull/bear cases from fundamental data. Up to 11 bullish and 7 bearish arguments per stock.

### Stock Search Page

The `/stocks` page provides:
- **Search** by symbol or company name (client-side filtering)
- **Browse** 2000+ stocks with pagination (100 at a time, "Show all" option)
- **Stock cards** with symbol, name, and navigation link

---

## 7. Market Summary (FII/DII Data) Feature

### Overview

The `/market-summary` page displays institutional activity data from NSE.

### Data Source

Fetched from: `GET https://data.arinedge.com/api/data/market-summary?months=1`

### Data Types Displayed

| Section | Description |
|---------|-------------|
| **FII/DII F&O Activity** | Foreign and Domestic institutional F&O positions |
| **Category Turnover (F&O)** | Trading volume by participant category |
| **Category Turnover (Cash)** | Cash market volume by participant category |
| **FII Derivatives Stats** | FII position data in derivatives |
| **Participant OI** | Open interest by participant type |

### Rendering

- Loading state with animated pulse skeleton
- Error state with message
- Data passed to `MarketSummaryTabs` component for tabbed display
- AI-generated summary block at top for Google AI Overviews

---

## 8. Blog & Educational Content

### Overview

22+ in-depth blog articles covering F&O trading, risk management, and quantitative strategies for Indian traders.

### Categories

| Category | Articles |
|----------|----------|
| Market Intelligence | Fundamentals, market analysis |
| Options Analytics | Greeks, IV, option chain, gamma exposure |
| Trading Strategies | Iron Condor, spreads, 0DTE, Nifty/Bank Nifty strategies |
| Risk Management | VaR, portfolio hedging, anomaly detection, cost analysis |
| Trading Costs | Hidden costs, STT breakdown, execution cost analysis |
| Educational | Options trading guides, technical analysis |

### Featured Articles

- "Hidden Costs of F&O Trading in India"
- "Best Options Analytics Platforms in India"
- "How to Reduce Slippage in Options Trading"
- "NSE Options Chain Analysis Guide"
- "SEBI Study: 9/10 F&O Traders Lose Money"
- "Gamma Exposure Tracking for Indian Markets"
- "Value at Risk (VaR) for F&O Traders"
- "Market Regime Detection Using HMM"
- "0DTE Options Trading Guide"
- "Implied Volatility Surface Reading"
- "Nifty 50 Options Strategies for Monthly Expiry"
- "Event-Driven Trading Strategy for India"
- "Portfolio Hedging for Indian F&O Traders"
- "Anomaly Detection for Portfolio Protection"
- "Execution Cost Analysis"
- "How Rising Oil Prices Impact Indian Stocks"
- "Understanding FPI Outflows"

### Features per Article

- **TL;DR Block:** Concise summary with bullet-point key takeaways (schema.org Speakable)
- **Table of Contents:** Auto-generated from headings
- **KaTeX Math Rendering:** For options formulas and Greeks
- **Definition Blocks:** Highlighted key term definitions
- **Blog FAQ:** Article-specific FAQ section
- **References Section:** Academic citations (Hull, Gatheral, Natenberg, etc.)
- **Author Bio:** Author attribution with expertise
- **Enhanced Schema:** BlogPosting schema with full E-E-A-T signals, citations, word count
- **AI Optimization:** Speakable schema, answer blocks for Google AI Overviews

### Blog Listing Page

- Category filter component
- Paginated post list
- CollectionPage schema
- Individual article schemas for all posts

---

## 9. Educational Hub (Learn)

The `/learn` page is a structured learning curriculum organizing all content into three tiers:

### Beginner — F&O Fundamentals
- F&O vs Intraday vs Delivery comparison
- NSE Options Chain Analysis Guide
- Hidden Costs of F&O Trading
- SEBI Study analysis
- STT Breakdown
- F&O Glossary

### Intermediate — Options Greeks & Strategies
- **Greeks:** Delta, Gamma, Theta, Vega, Rho (full dedicated pages)
- **Strategies:** Iron Condor, Bull Call Spread, Bear Put Spread, Straddle, Strangle, Butterfly
- **Analytics:** Gamma Exposure, IV Surface, 0DTE Guide, Nifty Strategies

### Advanced — Quantitative & Institutional
- Value at Risk (VaR) with parametric/historical/Monte Carlo methods
- Market Regime Detection with HMM
- Portfolio Hedging with PCA
- Execution Cost Analysis
- Real-Time Anomaly Detection
- Event-Driven Trading

---

## 10. Options Trading Hub

The `/options` page is a comprehensive topic cluster hub serving as the central resource for all options-related content.

### Sections

1. **Hero** — Gradient header with topic tags
2. **AI Summary Block** — Structured for Google AI Overviews
3. **Options Greeks** — Five Greek cards with direct links to dedicated pages
4. **Option Chain Analysis** — OI analysis, PCR, Max Pain, GEX, live chain links
5. **Trading Strategies** — 9 strategy cards with difficulty and outlook indicators
6. **Trading Costs** — Links to cost-related articles and calculator
7. **Risk Management** — VaR, hedging, anomaly detection, SEBI study
8. **Complete Resources** — All tools, glossary, calendar, specs in one grid
9. **FAQ Section** — 11 FAQs covering basics, costs, Greeks, strategies
10. **CTA** — Join waitlist

### Greeks Detail Pages

Five dedicated pages at `/options/greeks/[greek]`:
- **Delta** (Δ) — Price sensitivity, delta hedging, probability approximation
- **Gamma** (Γ) — Delta acceleration, gamma squeeze, expiry dynamics
- **Theta** (Θ) — Time decay, theta for buyers vs sellers, acceleration near expiry
- **Vega** (ν) — Volatility sensitivity, IV crush, vega for events
- **Rho** (ρ) — Interest rate sensitivity (negligible for short-dated options)

Each Greek page includes:
- Visual representation with Chart.js
- Key points
- FAQ section
- Related resources

---

## 11. F&O Glossary

75+ trading terms explained at `/glossary`, organized alphabetically with A-Z navigation.

### Terms Covered

Option Chain, Strike Price, Call Option, Put Option, Premium, Open Interest (OI), Implied Volatility (IV), Put-Call Ratio (PCR), Max Pain, Moneyness, ITM/ATM/OTM, Expiry Date, Weekly/Monthly Expiry, Delta, Gamma, Theta, Vega, Rho, India VIX, Futures, Options, Lot Size, SPAN Margin, Exposure Margin, STT, Turnover, Speculative Income, Non-Speculative Income, F&O Ban, MWPL, Volume, Bid-Ask Spread, Liquidity, Time Decay, Intrinsic Value, Time Value, Greeks, Volatility Smile, Call Writing, Put Writing, Iron Condor, Straddle, Strangle, Bull Call Spread, Bear Put Spread, Covered Call, Slippage, Execution Cost, Rollover, Basis, Contango, Backwardation, Hedging, Arbitrage, SEBI

### Schema

Uses `DefinedTermSet` and `ItemList` schema types for rich search results.

---

## 12. Trading Tools & Calculators

### Options P&L Calculator (`/tools/options-calculator`)
- Working interactive calculator
- Calculate P&L for calls and puts at expiry
- Breakeven point calculation
- Maximum profit and loss display
- Multiple scenario analysis
- Indian F&O lot size support

### Trading Cost Calculator (`/tools/cost-calculator`)
- Working interactive calculator
- Brokerage calculation
- STT breakdown
- GST and exchange fees
- SEBI turnover charges
- Stamp duty estimation

### Margin Calculator (`/tools/margin-calculator`)
- SPAN margin calculation
- Exposure margin estimation
- (Placeholder — coming with platform launch)

### Greeks Calculator (`/tools/greeks-calculator`)
- All five Greeks calculation
- (Placeholder — coming with platform launch)

### Straddle/Strangle Calculator (`/tools/straddle-calculator`)
- Long/short straddle and strangle P&L
- (Placeholder — coming with platform launch)

---

## 13. Sector Pages

16 sector pages at `/sector/[slug]` covering all F&O sectors:

| Slug | Sector | Key Stocks |
|------|--------|------------|
| `bfsi` | BFSI | HDFC Bank, ICICI Bank, SBI, Kotak, Axis |
| `it` | IT | TCS, Infosys, HCLTech, Wipro, Tech Mahindra |
| `auto` | Auto | Maruti, Tata Motors, M&M, Eicher, Bajaj Auto |
| `fmcg` | FMCG | ITC, HUL, Nestle, Britannia |
| `pharma` | Pharma | Sun Pharma, Dr Reddy's, Cipla, Divi's |
| `metals` | Metals | Tata Steel, JSW Steel, Hindalco, Coal India |
| `oil-gas` | Oil & Gas | Reliance, ONGC |
| `power` | Power | NTPC, Power Grid |
| `infra` | Infra | L&T, Adani Ports |
| `telecom` | Telecom | Bharti Airtel |
| `consumer` | Consumer | Titan, Asian Paints |
| `cement` | Cement | UltraTech, Grasim |
| `conglomerate` | Conglomerate | Adani Enterprises |
| `retail` | Retail | DMart, Trent |
| `internet` | Internet | Zomato |
| `healthcare` | Healthcare | Apollo Hospitals |

Each sector page includes:
- Sector description and analysis
- Complete F&O stock table (symbol, company, lot size, expiry)
- Related blog articles for the sector
- Links to other sectors
- CollectionPage schema

---

## 14. Options Strategies Encyclopedia

11 strategy pages at `/strategies/[slug]`:

| Strategy | Outlook | Risk | Complexity |
|----------|---------|------|------------|
| Iron Condor | Neutral / Range-bound | Medium | Intermediate |
| Bull Call Spread | Bullish | Low-Medium | Beginner |
| Bear Put Spread | Bearish | Low-Medium | Beginner |
| Straddle | High Volatility | High/Medium | Intermediate |
| Strangle | High Volatility | High/Medium | Intermediate |
| Covered Call | Neutral to mildly bullish | Low-Medium | Beginner |
| Credit Spread | Directional | Medium | Intermediate |
| Debit Spread | Directional | Low-Medium | Beginner |
| Calendar Spread | Neutral + IV | Medium | Advanced |
| Butterfly Spread | Range-bound | Low | Intermediate |
| 0DTE Strategy | Directional/Scalping | Very High | Advanced |
| Nifty Options Strategy | Varies | Medium | Intermediate |
| Bank Nifty Strategy | Varies | Medium-High | Intermediate |

Each strategy page includes:
- Complete specs (outlook, max profit, max loss, breakeven, best conditions, risk, complexity)
- HowTo schema with step-by-step instructions
- FAQ section
- CTA for platform waitlist

---

## 15. Index Pages

Four major index pages at `/indices/[slug]`:

| Index | Symbol | Lot | Tick | Expiry |
|-------|--------|-----|------|--------|
| Nifty 50 | NIFTY | 50 | 0.05 | Thursday |
| Bank Nifty | BANKNIFTY | 15 | 0.05 | Thursday |
| Finnifty | FINNIFTY | 40 | 0.05 | Tuesday |
| Midcap Nifty | MIDCPNIFTY | 75 | 0.05 | Wednesday |

Each index page includes:
- Hero section with gradient background
- Contract specifications table
- About the index with trading dynamics
- Options trading resources grid
- CTA for platform access
- Option chain sub-page

---

## 16. Contract Specifications & Expiry Calendar

### Contract Specs (`/contract-specs`)
Complete reference for all NSE F&O contracts with lot sizes, tick sizes, and expiry days.

### Expiry Calendar (`/expiry-calendar`)
NSE F&O expiry dates for 2026 showing:
- Weekly and monthly expiries
- Nifty (Thursday), Bank Nifty (Tuesday), Finnifty (Tuesday), Midcap Nifty (Wednesday)
- Stock F&O monthly expiries

---

## 17. Additional Pages

### About Page (`/about`)
- Company mission — closing the information asymmetry gap for retail F&O traders
- Six differentiators
- Nine modules overview
- Team background in institutional trading, quant research, software engineering
- Educational commitment
- Connect/social links

### Contact Page (`/contact`)
Contact form and email (`contact@arinedge.com`)

### Privacy Policy (`/privacy-policy`)
Standard privacy policy

### Terms of Service (`/terms-of-service`)
Standard terms of service

### FAQ Cluster Pages (`/faq/[cluster]`)
Structured FAQ pages organized by topic cluster

### Methodology (`/methodology`)
Data sources, methodology, and review process

### Data Reports (`/data` and `/data/[slug]`)
Static data report pages

### 404 Page (`/not-found`)
Custom 404 with navigation options and automatic uppercase-to-lowercase redirect for stock symbols

### Compare Pages (`/compare`)
Comparison pages (under construction)

---

## 18. Data Layer

### Static Data Files

| File | Contents |
|------|----------|
| `src/data/stocks/securities.json` | 2000+ NSE stock symbols and names |
| `src/data/stocks/index.json` | 75+ F&O stocks with lot size, tick, expiry, sector |
| `src/data/news-summary-june-1-2026.json` | Cached news summary |
| `src/app/news/data.json` | 50+ news articles with metadata |
| `src/app/blog/[slug]/data.json` | 22+ blog posts with full content |

### External API

**Base URL:** `https://data.arinedge.com`

| Endpoint | Purpose |
|----------|---------|
| `GET /api/news/summary` | Daily news summary (with optional `?report_date=`) |
| `GET /api/data/market-summary?months=1` | FII/DII market data |
| `GET /api/stocks/[symbol]` | Stock fundamental data |
| `GET /api/stocks/[symbol]/prices` | Stock price history |
| `GET /api/stocks/[symbol]/financials` | Financial statements |

### Types (`src/types/stock.ts`)

Key TypeScript interfaces:
- `CompanyInfo` — Name, sector, industry, description, website, contact
- `PricePoint` — Date, OHLCV data
- `StockRawInfo` — 120+ fields including prices, fundamentals, ratios, ownership, risk
- `StockApiData` — Symbol + info + financials + holders + prices + earnings
- `AnalystRating` — Ratings and target prices
- `PeerStock` — Peer comparison data
- `HolderEntry` — Institutional holder data
- `ScorecardItem` — Scorecard components
- `QuickInsight` — Quick insight display
- `AIAnalysisCard` — AI analysis sections
- `BullBearPoint` — Bull/bear arguments with confidence
- `OpportunityRisk` — Opportunities and risks with severity
- `FinancialKPI` — Period-over-period KPIs
- `SmartInsight` — Natural language insights
- `FAQItem` — Question/answer pairs

---

## 19. SEO & Structured Data Strategy

### Schema Types Used

| Schema Type | Where Used |
|-------------|------------|
| Organization | Layout (global), all pages via `@id` reference |
| WebSite | Layout (global) with SearchAction |
| SoftwareApplication | Layout (global) — full feature list and pricing |
| FinancialService | Layout (global) |
| Person | Layout (global) — organization representative |
| WebPage | Market summary, contract specs, expiry calendar |
| CollectionPage | Sector pages, blog listing, options hub, learning hub |
| Article / BlogPosting | Blog articles with full E-E-A-T signals |
| NewsArticle | News articles |
| FAQPage | FAQ sections across the site |
| BreadcrumbList | Every page with breadcrumb navigation |
| SpeakableSpecification | Pages optimized for Google Assistant/AI |
| HowTo | Strategy pages with step-by-step instructions |
| DefinedTermSet | Glossary |
| ItemList | Glossary listing |
| Dataset | Market data pages |
| ItemPage | Data-heavy pages |
| FinancialProduct | Stock pages (main entity) |

### E-E-A-T Optimization

- Enhanced Organization schema with full entity context
- Academic citations in blog articles (Hull, Gatheral, Natenberg, etc.)
- Author credentials and expertise
- Word count tracking for depth signals
- Date-modified freshness signals
- License information (CC BY-NC-ND 4.0)
- Entity graph connections to Wikipedia and Wikidata

### AI Optimization

- `generateSpeakableSchema()` — For voice search and AI assistants
- `generateAnswerBlocks()` — HTML snippets optimized for Google AI Overviews
- `generateKnowledgeGraphSchema()` — Entity relationship mapping

### Indexing

- `robots.txt` allows all crawlers
- Automatic sitemap generation via `scripts/generate-sitemap.mjs`
- Google Analytics (G-X72L00GGZN)
- Google Tag Manager (GTM-ND28R36B)
- Google Search Console verification

---

## 20. Component Library

The project has 70 React components organized in `src/components/`:

### Layout Components
- **Header** — Sticky glass header with navigation (Home, Markets, Stocks, News, Blog) and waitlist CTA. Mobile hamburger menu.
- **Footer** — Site footer
- **SectionNav** — Section navigation
- **TabLayout** — Tab-based layout
- **TableOfContents** — Auto-generated TOC

### Homepage Components
- **Hero** — Animated hero with P&L graph canvas visualization
- **Features** — Feature descriptions
- **FeatureCard** — Individual feature cards
- **KiyanNet** — KiyanNet feature section
- **NexusSection** — Nexus feature section
- **MarketRadar** — Market Radar feature section
- **QuantCore** — Quant Core feature section
- **OptionsExpiry** — Options Expiry section
- **Balancer** — Balancer feature section
- **ScreenerSection** — Screener feature section
- **TradeLab** — Trade Lab section
- **AnalyticsSection** — Analytics section
- **StatsCounter** — Statistics counter
- **Pricing** — Pricing tiers display
- **Waitlist** — Email waitlist signup form
- **FaqSection** — FAQ accordion section

### Stock Analysis Components
- **StockSearch** — Stock search with autocomplete
- **StockHeader** — Stock price header
- **StockHeaderHero** — Enhanced stock header
- **StockMetrics** — Key metrics display
- **StockScorecard** — 8-dimension scorecard
- **StockDetail** — Main stock detail container
- **StockPageClient** — Full stock page client component
- **ChartsSection** — Price charts using lightweight-charts
- **QuickInsightsGrid** — Quick insights grid
- **AIScorecard** — AI-powered analysis
- **AIAnalysisSection** — AI analysis section
- **ValuationGrid** — Valuation metrics
- **BullBearSection** — Bull/bear arguments
- **OpportunitiesRisks** — Opportunities and risks
- **FinancialHealthDashboard** — Financial KPIs
- **FinancialStatements** — Income, balance sheet, cash flow
- **FinancialTable** — Financial data tables
- **KeyRatios** — Key financial ratios
- **BalanceSheet** — Balance sheet display
- **CashFlow** — Cash flow statement
- **ProfitLoss** — Profit & loss statement
- **QuarterlyResults** — Quarterly results
- **Shareholding** — Shareholding pattern
- **PeerComparison** — Peer comparison
- **SmartInsights** — Natural language insights
- **StockFAQSection** — Stock-specific FAQ

### News Components
- **MarketNewsClient** — Full news summary dashboard
- **MarketSummaryClient** — FII/DII data client
- **MarketSummaryTabs** — Tabbed market summary display

### Blog Components
- **BlogPostClient** — Full blog post renderer
- **BlogPostList** — Blog listing
- **CategoryFilter** — Category filter
- **AuthorBio** — Author biography
- **TLDRBlock** — TL;DR summary blocks
- **DefinitionBlock** — Highlighted definitions
- **BlogContent** — Blog content wrapper
- **BlogFAQ** — Blog FAQ section
- **ReferencesSection** — Academic references

### Tool Components
- **OptionsPnLCalculator** — Interactive P&L calculator
- **CostCalculator** — Interactive cost calculator
- **CostCalculator** (also in homepage) — Hidden cost calculator
- **CostFunnel** — Cost breakdown funnel
- **CostSection** — Cost display section

### Utility Components
- **FontLoader** — Deferred font loading
- **ParticleNetwork** — Background particle animation
- **ui** — Shared UI primitives
- **icons** — SVG icon library
- **AnalystCard** — Analyst rating card
- **FallbackSpecs** — Fallback specifications table

---

## 21. Utility Library

| File | Purpose |
|------|---------|
| `lib/constants.ts` | Site metadata, navigation, feature descriptions, pricing tiers, tier features |
| `lib/seo.ts` | Schema generators: Organization, WebSite, SoftwareApp, Person, BreadcrumbList, FAQPage, Article, NewsArticle, FinancialService |
| `lib/enhanced-schema.ts` | Enhanced schemas: Organization (with entity context), WebSite, About, Glossary, Contract Specs, Expiry Calendar, Stock Pages, Articles, HowTo, Dataset, NewsArticle |
| `lib/stock-metrics.ts` | Stock scoring engine (8 dimensions, 20+ scoring rules), valuation metrics, trend analysis, CAGR, YoY change, price stats, insight generation, bull/bear generation, opportunity/risk generation, number formatting |
| `lib/financials.ts` | Financial data pivot tables, Indian number formatting (Cr/L) |
| `lib/faq-data.ts` | FAQ datasets: General, Stock, Strategy, Greek, Index, Tool FAQs |
| `lib/ai-optimization.ts` | AI optimization: Speakable schema, answer blocks, knowledge graph schema |
| `lib/entity-graph.ts` | Entity graph with financial entities for knowledge graph connections |
| `lib/internal-linking.ts` | Internal linking optimization |
| `lib/references.ts` | Reference data for citations |
| `lib/schema-templates.ts` | Page-specific schema templates (index, strategy, calculator) |
| `lib/topic-clusters.ts` | Topic cluster management, internal links, cluster FAQs |

---

## 22. Configuration & Build

### Next.js Config (`next.config.ts`)
```typescript
output: "export"          // Static HTML export
images: { unoptimized: true }
experimental: { inlineCss: true }
```

### Key Scripts
```json
"dev": "next dev",
"build": "next build && node scripts/generate-sitemap.mjs",
"start": "npx serve@latest out/ -l 3000"
```

### Dependencies
- **Next.js 16.2.6** — Latest with App Router
- **React 19.2.4** — Latest React
- **Tailwind CSS v4** — Utility-first CSS (no PostCSS config needed)
- **Chart.js 4.5.1 + react-chartjs-2** — Charting library
- **lightweight-charts 5.2.0** — Financial charts (TradingView)
- **framer-motion 12.38.0** — Animation library
- **KaTeX 0.16.46** — Math rendering (blog)
- **FontAwesome 7.x** — Icons

### Deployment
- **Static Export** to `out/` directory
- **Nginx** reverse proxy with the provided `nginx.conf`
- **Deploy script** (`deploy.sh`) for automated deployment
- **Sitemap** generated automatically during build

---

## 23. Monetization & Pricing

### Tiers

| Tier | Price | Tagline | Key Features |
|------|-------|---------|--------------|
| **Free** | ₹0/mo | "See the data first" | 1 backtest strategy, weekly analytics summary |
| **Starter** | ₹499/mo | "Daily market context" | KiyanNet daily digest, Nexus daily alerts, EOD option chain, 5 strategies, full reports |
| **Pro** | ₹1,499/mo | "Full platform. Real-time." | Full KiyanNet chains, real-time Nexus, options terminal with GEX, 15 strategies, all scanners, advanced analytics |
| **Enterprise** | ₹4,999/mo | "For funds, desks & pros" | Everything + API access, priority alerts, custom limits, unlimited backtesting, full Research Intelligence |

### Feature Availability Matrix

10 product categories × 4 tiers, with sub-feature granularity (4 sub-options each where applicable).

### Current State
- **Waitlist mode** — Platform is not yet publicly available
- Users join waitlist via email signup on the homepage
- Free tools (2/5 calculators) are available for immediate use

---

## 24. Future Platform Modules (described on site, not yet live)

The landing site describes the full vision; the following are **not yet built** but documented as planned features:

- **KiyanNet** — Event chain intelligence engine
- **Nexus** — Real-time anomaly detection
- **Market Radar** — Market microstructure analysis
- **Quant Core** — Regime detection and conviction scoring
- **Options Terminal** — Complete options workstation
- **Balancer** — Portfolio risk management suite
- **Screener** — Multi-factor stock screening
- **Backtest Engine** — Full strategy backtesting
- **Analytics** — Performance attribution
- **Research Intelligence** — Financial forensics
- **Paper Trading** — Live market simulation
- **API Access** — Enterprise data API

---

## Appendix: Key Files Reference

| File Path | Purpose |
|-----------|---------|
| `src/app/layout.tsx` | Root layout with global schemas, GA, GTM, fonts |
| `src/app/page.tsx` | Landing page with all feature sections |
| `src/app/news/page.tsx` | AI news summary (SSR with ISR) |
| `src/app/news/[slug]/page.tsx` | News article detail (SSG) |
| `src/app/news/data.json` | 50+ news articles |
| `src/app/stocks/page.tsx` | Stock screener/client |
| `src/app/stocks/StocksPageClient.tsx` | 2000+ stock search |
| `src/app/stocks/[symbol]/page.tsx` | Individual stock page (SSG) |
| `src/app/market-summary/page.tsx` | FII/DII market data |
| `src/app/options/page.tsx` | Options Trading Hub |
| `src/app/options/greeks/[greek]/page.tsx` | Greek detail pages |
| `src/app/learn/page.tsx` | Educational hub |
| `src/app/blog/page.tsx` | Blog listing |
| `src/app/blog/[slug]/page.tsx` | Blog post (SSG) |
| `src/app/blog/[slug]/data.json` | All blog post data |
| `src/app/glossary/page.tsx` | 75+ term glossary |
| `src/app/sector/[slug]/page.tsx` | 16 sector pages |
| `src/app/strategies/[slug]/page.tsx` | 11 strategy pages |
| `src/app/tools/[slug]/page.tsx` | 5 calculator tools |
| `src/app/indices/[slug]/page.tsx` | 4 index pages |
| `src/app/indices/[slug]/option-chain/page.tsx` | Option chain pages |
| `src/app/faq/[cluster]/page.tsx` | FAQ cluster pages |
| `src/app/about/page.tsx` | About page |
| `src/app/contact/page.tsx` | Contact page |
| `src/app/contract-specs/page.tsx` | F&O contract specs |
| `src/app/expiry-calendar/page.tsx` | Expiry calendar |
| `src/app/methodology/page.tsx` | Data methodology |
| `src/app/privacy-policy/page.tsx` | Privacy policy |
| `src/app/terms-of-service/page.tsx` | Terms of service |
| `src/app/not-found.tsx` | 404 page |
| `src/types/stock.ts` | All TypeScript types |
| `src/lib/constants.ts` | Site constants and features |
| `src/lib/seo.ts` | Schema generators |
| `src/lib/enhanced-schema.ts` | Enhanced schemas |
| `src/lib/stock-metrics.ts` | Stock scoring engine |
| `src/lib/financials.ts` | Financial data utilities |
| `src/lib/faq-data.ts` | FAQ datasets |
| `src/lib/ai-optimization.ts` | AI search optimization |
| `src/data/stocks/securities.json` | 2000+ NSE stocks |
| `src/data/stocks/index.json` | 75+ F&O stock specs |
| `next.config.ts` | Next.js configuration |
| `package.json` | Dependencies and scripts |
