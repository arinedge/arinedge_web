# ArinEdge Portal Rebuild Dev Plan

## 1. Objective

Build a complete new Angular portal for ArinEdge using the current `templates/` folder as the design and product source of truth.

The existing Angular app at:

```text
/Users/madhusha/companies/arinedge/dev/portal/frontend
```

must be treated as the functionality source. The new portal should reuse its working behavior, services, routes, auth flow, graph tools, F&O logic, and backend integrations, but not its current visual design.

The backend at:

```text
/Users/madhusha/companies/arinedge/dev/portal/backend
```

is the API source of truth. If backend README documentation and backend route code disagree, use backend route code.

The static ArinEdge template at:

```text
/Users/madhusha/companies/arinedge/dev/portal/arinedge_web/templates/arinedge_static_template
```

is the UI source of truth.

## 2. Non-Negotiable Design Rules

- Use a light UI only.
- Never create a dark full-page background.
- Never create gradient backgrounds.
- Use white cards with soft borders.
- Use navy only for brand text, compact accents, avatar areas, logo mark backgrounds, and selected high-authority UI elements.
- Use blue only for primary actions, active navigation, chart highlights, and important signal accents.
- Use the template tokens exactly as the base system.
- Do not import the old frontend's Coinbase-like visual style.
- Do not create a generic SaaS landing-page look.
- Do not use stock-tip language such as "buy call", "sell call", "sure shot", "guaranteed return", "target price", or "best stock to buy".
- The portal must feel like a calm market-intelligence control room for Indian markets.

## 3. Source References

Use these template files first:

```text
templates/ArinEdge-brand.txt
templates/arinedge-overview.md
templates/nexus_README.md
templates/market_data_sync_README.md
templates/arinedge_static_template/README.md
templates/arinedge_static_template/docs/DESIGN_SYSTEM.md
templates/arinedge_static_template/docs/COMPONENTS.md
templates/arinedge_static_template/docs/PAGE_STRUCTURE.md
templates/arinedge_static_template/docs/INTEGRATION_NOTES.md
templates/arinedge_static_template/docs/ARINEDGE_IDEA.md
templates/arinedge_static_template/assets/css/arinedge-template.css
templates/arinedge_static_template/assets/js/arinedge-dashboard.js
templates/arinedge_static_template/index.html
```

Use these existing frontend areas as behavior references:

```text
/Users/madhusha/companies/arinedge/dev/portal/frontend/src/app/app.routes.ts
/Users/madhusha/companies/arinedge/dev/portal/frontend/src/app/app.config.ts
/Users/madhusha/companies/arinedge/dev/portal/frontend/src/app/shared/services
/Users/madhusha/companies/arinedge/dev/portal/frontend/src/app/shared/guards
/Users/madhusha/companies/arinedge/dev/portal/frontend/src/app/shared/interceptors
/Users/madhusha/companies/arinedge/dev/portal/frontend/src/app/shared/components
/Users/madhusha/companies/arinedge/dev/portal/frontend/src/app/pages
/Users/madhusha/companies/arinedge/dev/portal/frontend/src/environments
```

Use these backend API files as route references:

```text
/Users/madhusha/companies/arinedge/dev/portal/backend/app/api/v1/__init__.py
/Users/madhusha/companies/arinedge/dev/portal/backend/app/api/v1/auth.py
/Users/madhusha/companies/arinedge/dev/portal/backend/app/api/v1/users.py
/Users/madhusha/companies/arinedge/dev/portal/backend/app/api/v1/market_data.py
/Users/madhusha/companies/arinedge/dev/portal/backend/app/api/v1/fno.py
/Users/madhusha/companies/arinedge/dev/portal/backend/app/api/v1/news.py
/Users/madhusha/companies/arinedge/dev/portal/backend/app/api/v1/graph.py
/Users/madhusha/companies/arinedge/dev/portal/backend/app/api/v1/admin_monitor.py
/Users/madhusha/companies/arinedge/dev/portal/backend/app/api/v1/brokers.py
```

## 4. Recommended Scaffold

Create a new Angular standalone app in the current project root:

```text
/Users/madhusha/companies/arinedge/dev/portal/arinedge_web
```

Recommended command:

```bash
npx @angular/cli@latest new arinedge_web --directory . --standalone --routing --style=scss --skip-git
```

If Angular CLI refuses because the folder is not empty, scaffold into a temporary folder and move the generated Angular files into this root without deleting `templates/`:

```bash
npx @angular/cli@latest new arinedge_web_new --standalone --routing --style=scss --skip-git
```

Then move the generated app files into:

```text
/Users/madhusha/companies/arinedge/dev/portal/arinedge_web
```

Keep `templates/` and `devplan.md`.

## 5. Dependencies

Install current compatible releases at implementation time:

```bash
npm install bootstrap @fortawesome/fontawesome-free echarts ngx-echarts lightweight-charts ag-grid-angular ag-grid-community ngx-toastr
```

If Angular animations are not already configured, add animation providers:

```ts
provideAnimations()
```

Use these libraries for these purposes:

| Need | Library |
|---|---|
| Layout primitives | Bootstrap 5 |
| Icons | FontAwesome |
| Dashboard charts | ECharts through `ngx-echarts` |
| Candlestick and price charts | `lightweight-charts` |
| Large tables | AG Grid Community |
| Toast notifications | `ngx-toastr` |
| Interactive entity graph | Current Cytoscape implementation from old frontend |

Do not install both old `font-awesome` v4 and new `@fortawesome/fontawesome-free`. Use only `@fortawesome/fontawesome-free`.

## 6. Global Styling System

Create:

```text
src/styles.scss
src/styles/_tokens.scss
src/styles/_layout.scss
src/styles/_cards.scss
src/styles/_buttons.scss
src/styles/_tables.scss
src/styles/_forms.scss
src/styles/_badges.scss
src/styles/_charts.scss
src/styles/_ag-grid.scss
src/styles/_utilities.scss
```

Import them from `src/styles.scss`:

```scss
@use "styles/tokens";
@use "styles/layout";
@use "styles/cards";
@use "styles/buttons";
@use "styles/tables";
@use "styles/forms";
@use "styles/badges";
@use "styles/charts";
@use "styles/ag-grid";
@use "styles/utilities";

@import "bootstrap/scss/bootstrap";
@import "@fortawesome/fontawesome-free/css/all.min.css";
@import "ngx-toastr/toastr";
```

Use these exact CSS variables as the global token base:

```scss
:root {
  --ae-navy: #031326;
  --ae-deep-navy: #061A35;
  --ae-blue: #006DFF;
  --ae-signal-blue: #009DFF;
  --ae-bg: #F6F8FB;
  --ae-surface: #FFFFFF;
  --ae-border: #E2E8F0;
  --ae-text: #172033;
  --ae-muted: #64748B;
  --ae-soft: #EFF4FA;
  --ae-green: #0F9F6E;
  --ae-orange: #F59E0B;
  --ae-red: #DC2626;
}
```

Global body rules:

```scss
body {
  margin: 0;
  background: var(--ae-bg);
  color: var(--ae-text);
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
}
```

Port the reusable classes from `templates/arinedge_static_template/assets/css/arinedge-template.css`:

```text
.ae-app
.ae-sidebar
.ae-sidebar-brand
.ae-brand-mark
.ae-brand-name
.ae-brand-subtitle
.ae-nav
.ae-nav-label
.ae-main
.ae-topbar
.ae-search
.ae-topbar-actions
.ae-btn-primary
.ae-avatar
.ae-page
.ae-section-head
.ae-section-title
.ae-eyebrow
.ae-muted
.ae-card
.ae-status-card
.ae-dot
.ae-kpi
.ae-kpi-icon
.ae-card-head
.ae-chip
.ae-chart
.ae-table
.ae-badge
.ae-chain
.ae-feature
.ae-two-col-list
.ae-check-list
.ae-alert-card
.ae-stock-layout
.ae-pill-grid
.ae-doc-card
```

Override the static template's wide sidebar sizing for the new portal:

```scss
.ae-sidebar {
  width: 92px;
  padding: 14px 10px;
}

.ae-main {
  margin-left: 92px;
}

.ae-sidebar-brand {
  justify-content: center;
  padding: 8px 0 14px;
}

.ae-sidebar-brand .ae-brand-name,
.ae-sidebar-brand .ae-brand-subtitle {
  display: none;
}

.ae-nav a {
  min-height: 74px;
  flex-direction: column;
  justify-content: center;
  gap: 7px;
  padding: 9px 6px;
  text-align: center;
  font-size: 11px;
  line-height: 1.1;
}

.ae-nav a i {
  width: auto;
  font-size: 18px;
}

.ae-nav-label {
  text-align: center;
  font-size: 9px;
  padding: 10px 0 6px;
}

@media (max-width: 992px) {
  .ae-main {
    margin-left: 0;
  }
}
```

Add topbar market chip classes:

```scss
.ae-market-strip {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: none;
}

.ae-market-chip {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
  min-height: 36px;
  padding: 7px 10px;
  border: 1px solid var(--ae-border);
  border-radius: 999px;
  background: var(--ae-surface);
  color: var(--ae-text);
  font-size: 12px;
  font-weight: 750;
}

.ae-market-chip small {
  color: var(--ae-muted);
  font-weight: 650;
}

.ae-market-chip .up {
  color: var(--ae-green);
}

.ae-market-chip .down {
  color: var(--ae-red);
}
```

Add AG Grid theme overrides using the same light tokens. Do not use a dark AG Grid theme.

## 7. Target App Structure

Recommended structure:

```text
src/app/
  app.config.ts
  app.routes.ts
  app.ts
  app.html
  core/
    auth/
      auth.guard.ts
      auth.interceptor.ts
      auth.service.ts
    config/
      nav.config.ts
    services/
      market-data.service.ts
      fno.service.ts
      graph.service.ts
      news.service.ts
      nexus.service.ts
      admin-monitor.service.ts
      brokers.service.ts
      toast.service.ts
    types/
      auth.types.ts
      fno.types.ts
      graph.types.ts
      market.types.ts
      news.types.ts
      nexus.types.ts
  layout/
    app-shell/
    sidebar/
    topbar/
    market-chips/
  shared/
    components/
      ae-card/
      ae-kpi-card/
      ae-chart-card/
      ae-page-header/
      ae-badge/
      ae-empty-state/
      ae-loading-state/
      ae-data-grid/
      graph-canvas/
      command-bar/
      entity-list/
      entity-panel/
      time-scrubber/
    utils/
      option-chain.util.ts
      chart-theme.util.ts
      date.util.ts
  auth/
    login/
    signup/
    forgot-password/
    reset-password/
  pages/
    dashboard/
    kiyannet/
    nexus/
    entity-graph/
    risk/
    options/
    claims/
    alerts/
    stocks/
    screener/
    backtest/
    balancer/
    analytics/
    papertrade/
    profile/
```

## 8. App Shell

Replace the old horizontal navbar with the template shell, but use a more compact sidebar than the static HTML template.

Authenticated app layout:

```html
<div class="ae-app">
  <app-sidebar />
  <main class="ae-main">
    <app-topbar />
    <router-outlet />
  </main>
</div>
```

Auth pages should render without sidebar, topbar, or footer.

Sidebar requirements:

- Use a compact vertical rail layout, not the current old full horizontal navbar and not a wide text-heavy sidebar.
- Each nav item must show the icon on top and a short label underneath.
- Use short labels only: `Home`, `Kiyan`, `Nexus`, `Graph`, `Risk`, `Opts`, `Claims`, `Alerts`, `Stocks`, `Scan`, `Test`, `Balance`, `Stats`, `Paper`, `Profile`.
- Keep full route names available through `aria-label`, `title`, or tooltip text for accessibility.
- Recommended sidebar width: `92px` on desktop.
- Recommended nav item size: `72px` to `78px` high with centered icon and label.
- Icon size should be visually primary; short label should be small, readable, and muted until active.
- Active state should use template styling: light blue background, blue icon/text, rounded corners.
- On mobile, the sidebar can become an off-canvas rail; it should still use icon-over-label items.

Topbar requirements:

- Mobile sidebar toggle.
- Global entity/event/search input.
- Integrated live market chips from the existing frontend's second navbar behavior.
- Show only required live data in the topbar; do not create a second navbar or separate marketbar row.
- Required topbar market chips:
  - NIFTY
  - BANKNIFTY
  - FINNIFTY if available
  - SENSEX if available
  - Market open/closed status
- Each chip should show symbol, last price, change, and change percent when available.
- Keep market chips horizontally scrollable or collapsible on small screens.
- Use green/red text only for price movement; keep chip backgrounds white or soft token colors.
- Help button.
- New Alert button.
- Notification icon.
- User avatar menu with Profile and Sign out.

Sidebar brand requirements:

- Use `arinedge-mark.svg` from the template assets.
- Use route-aware active state.
- Collapse off-canvas on mobile.
- Close after route click on mobile.

Copy assets into:

```text
public/assets/logo/arinedge-mark.svg
public/assets/logo/favicon.ico
```

## 9. Navigation Model

Create `src/app/core/config/nav.config.ts`.

Use this nav model. `label` is the full accessible name, and `shortLabel` is what appears under the icon in the compact sidebar:

```ts
export const NAV_GROUPS = [
  {
    label: 'Intelligence',
    items: [
      { path: '/dashboard', label: 'Overview', shortLabel: 'Home', icon: 'fa-solid fa-grid-2' },
      { path: '/kiyannet', label: 'Kiyannet Events', shortLabel: 'Kiyan', icon: 'fa-solid fa-link' },
      { path: '/nexus', label: 'Nexus Anomalies', shortLabel: 'Nexus', icon: 'fa-solid fa-bolt' },
      { path: '/entity-graph', label: 'Entity Graph', shortLabel: 'Graph', icon: 'fa-solid fa-diagram-project' },
      { path: '/risk', label: 'Risk System', shortLabel: 'Risk', icon: 'fa-solid fa-shield-halved' },
      { path: '/options', label: 'Options Positioning', shortLabel: 'Opts', icon: 'fa-solid fa-chart-simple' },
      { path: '/claims', label: 'Claim Verification', shortLabel: 'Claims', icon: 'fa-solid fa-circle-check' }
    ]
  },
  {
    label: 'Workspace',
    items: [
      { path: '/alerts', label: 'Alerts', shortLabel: 'Alerts', icon: 'fa-solid fa-bell' },
      { path: '/stocks', label: 'Stock Intelligence', shortLabel: 'Stocks', icon: 'fa-solid fa-building-columns' },
      { path: '/screener', label: 'Screener', shortLabel: 'Scan', icon: 'fa-solid fa-filter' },
      { path: '/backtest', label: 'Backtest', shortLabel: 'Test', icon: 'fa-solid fa-flask' },
      { path: '/balancer', label: 'Balancer', shortLabel: 'Balance', icon: 'fa-solid fa-scale-balanced' },
      { path: '/analytics', label: 'Analytics', shortLabel: 'Stats', icon: 'fa-solid fa-chart-pie' },
      { path: '/papertrade', label: 'Paper Trade', shortLabel: 'Paper', icon: 'fa-solid fa-file-lines' },
      { path: '/profile', label: 'Profile', shortLabel: 'Profile', icon: 'fa-solid fa-user' }
    ]
  }
];
```

Do not keep the old navbar dropdown structure unless a page explicitly needs sub-navigation inside its own page.

## 10. Routes

Public routes:

```text
/login
/signup
/forgot-password
/reset-password
```

Protected routes:

```text
/dashboard
/kiyannet
/kiyannet/news
/kiyannet/news/:id
/nexus
/entity-graph
/risk
/options
/options/chain
/options/surface
/options/gamma
/options/calendar
/claims
/alerts
/stocks
/stocks/:symbol
/screener
/screener/vcp
/screener/hawkes
/screener/volume
/screener/custom
/backtest
/backtest/strategy
/backtest/options
/backtest/stocks
/backtest/multi-asset
/balancer
/balancer/var
/balancer/pca
/balancer/correlation
/balancer/hedge
/analytics
/papertrade
/profile
```

Redirects:

```text
/ -> /dashboard
/expiry-chain -> /options/chain
/expiry-surface -> /options/surface
/expiry-gamma -> /options/gamma
/expiry-calendar -> /options/calendar
```

All protected routes must use `AuthGuard`.

## 11. Core Services

Migrate these services from the current Angular app:

```text
AuthService
MarketDataService
FnoService
GraphService
NewsService
AuthGuard
authInterceptor
```

Modernize naming to `.service.ts`, but keep behavior.

Add these services:

```text
NexusService
AdminMonitorService
BrokerService
ToastService
```

Environment files:

```ts
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8000',
  wsUrl: 'ws://localhost:8000'
};
```

```ts
export const environment = {
  production: true,
  apiUrl: 'https://api.arinedge.com',
  wsUrl: 'wss://api.arinedge.com'
};
```

Use JWT from `localStorage.token` for now to preserve current behavior.

Interceptor behavior:

- Add `Authorization: Bearer <token>` when token exists.
- On HTTP 401, clear `token` and `user`.
- Redirect to `/login`.
- Show a toast: "Session expired. Please sign in again."

## 12. Backend API Map

Use these code-confirmed backend endpoints.

Auth:

```text
POST /api/v1/auth/signup
POST /api/v1/auth/login
GET  /api/v1/auth/me
POST /api/v1/auth/logout
POST /api/v1/auth/verify-email
POST /api/v1/auth/resend-verification
POST /api/v1/auth/forgot-password
POST /api/v1/auth/reset-password
```

Users:

```text
GET    /api/v1/users/me
PUT    /api/v1/users/me
DELETE /api/v1/users/me
```

Brokers:

```text
GET    /api/v1/brokers/
POST   /api/v1/brokers/
GET    /api/v1/brokers/{broker_id}
PUT    /api/v1/brokers/{broker_id}
DELETE /api/v1/brokers/{broker_id}
```

Market data:

```text
GET /api/v1/market/data
GET /api/v1/market/refresh
WS  /api/v1/market/ws
```

F&O:

```text
GET  /api/v1/fno/symbols
GET  /api/v1/fno/symbols/{symbol}/expiries
GET  /api/v1/fno/option-chain
POST /api/v1/fno/subscribe
GET  /api/v1/fno/instruments/{instrument_key}
GET  /api/v1/fno/stats
```

News:

```text
GET /api/v1/news
GET /api/v1/news/filters
GET /api/v1/news/{news_id}
GET /api/v1/news/{news_id}/extraction
```

Graph:

```text
GET  /api/v1/graph/entities
GET  /api/v1/graph/entities/{entity_id}
GET  /api/v1/graph/entities/{entity_id}/graph
GET  /api/v1/graph/entities/{entity_id}/events
GET  /api/v1/graph/entities/{entity_id}/metrics
GET  /api/v1/graph/entities/{entity_id}/relationships
GET  /api/v1/graph/summary
GET  /api/v1/graph/influence
GET  /api/v1/graph/influence/path
POST /api/v1/graph/pipeline/run-incremental
POST /api/v1/graph/pipeline/run-full
POST /api/v1/graph/pipeline/reset-cursors
POST /api/v1/graph/pipeline/reprocess/{extraction_id}
GET  /api/v1/graph/pipeline/status
POST /api/v1/graph/admin/merge-entities
PUT  /api/v1/graph/admin/relationships/{relationship_id}
```

Admin monitor:

```text
GET  /api/v1/admin/services
GET  /api/v1/admin/services/{service_name}
GET  /api/v1/admin/services/{service_name}/runs
GET  /api/v1/admin/tables
GET  /api/v1/admin/tables/{table_name}
POST /api/v1/admin/tables/refresh
GET  /api/v1/admin/dashboard
```

Waitlist, if needed later:

```text
POST /api/v1/waitlist
GET  /api/v1/waitlist/stats/{email}
```

## 13. Page Requirements

### Dashboard - Market Intelligence Control Room

Route:

```text
/dashboard
```

Purpose:

- Main overview for the portal.
- Should look close to the static template homepage section.

Components:

- Page header with eyebrow: `Market Intelligence`
- Title: `Market Intelligence Control Room`
- Status card with market connection status.
- KPI cards:
  - Active anomalies
  - Event chains
  - Market stress
  - Claims checked
- ECharts line chart: market stress timeline.
- ECharts pie chart: signal family mix.
- AG Grid or light table: latest alerts/signals.
- Feature cards linking to Kiyannet, Nexus, Options, Risk, Claims, Stock Intelligence.

Data:

- Use `/api/v1/market/data` for market status and indices.
- Use available graph summary endpoints for entity/event metrics.
- Use placeholders only where backend endpoint does not yet exist.

### Kiyannet Events

Route:

```text
/kiyannet
```

Purpose:

- Event intelligence and entity relationship graph.

Migrate current Kiyannet behavior:

- Search entity.
- Filter entity type and sector.
- Load first entity graph on page load.
- Select entity.
- Hover highlights graph path.
- Double click focuses entity.
- Refresh current graph.
- Trigger full graph pipeline.
- Date range scrubber reserved for future filtering.

Use current components as a base:

```text
command-bar
entity-list
graph-canvas
entity-panel
time-scrubber
```

Visual changes:

- Wrap the graph interface in the template card system.
- Remove any dark terminal styling.
- Use white panels, soft borders, and navy headings.

### Nexus Anomalies

Route:

```text
/nexus
```

Purpose:

- Anomaly intelligence, signal families, risk context, and unusual behavior.

Do not present Nexus as broker connections or generic automations.

Required sections:

- KPI cards:
  - Current stress score
  - Active anomalies
  - Open episodes
  - Data quality status
- Signal table columns:
  - Signal
  - Family
  - Severity
  - Evidence
  - Meaning
  - Confidence
  - Updated
- Charts:
  - Stress score history
  - Signal family mix
  - Risk radar
  - OI buildup by strike when symbol is selected
- Alerts panel:
  - "Something unusual is happening here" framing.

Preferred future `NexusService` methods:

```ts
getRiskDashboard()
getLatestSignals(params)
getSignalsByFamily(family)
getRegimeSnapshots(params)
getAnomalyScores(params)
getStressHistory(params)
getEvents(params)
getAlerts(params)
getOptionsOverview(symbol)
getOiByStrike(symbol)
```

If the backend API gateway does not expose Nexus endpoints yet, implement the page with clear service methods and temporary empty states.

### Entity Graph

Route:

```text
/entity-graph
```

Purpose:

- Dedicated graph exploration page.

Required:

- Entity search.
- Graph visualization.
- Entity metrics.
- Relationship table.
- Event timeline.
- Influence path query if source and target are selected.

Use `GraphService`.

### Risk System

Route:

```text
/risk
```

Purpose:

- Market risk and stress explanation.

Required modules:

- Market stress index.
- Volatility stress score.
- Liquidity risk score.
- Event risk score.
- Correlation risk score.
- Gap risk detector.
- Circuit filter proximity.
- Crash-risk early warning.
- Portfolio exposure risk.
- Stop-loss cluster estimate.

Use template radar chart style.

### Options Positioning

Routes:

```text
/options
/options/chain
/options/surface
/options/gamma
/options/calendar
```

Purpose:

- Convert option-chain data into readable market structure.

Data:

- `FnoService.getSymbols`
- `FnoService.getExpiries`
- `FnoService.getOptionChain`
- `FnoService.subscribeChain`

Required:

- Symbol search.
- Expiry selector.
- Subscribe/refresh button.
- AG Grid option chain table.
- ATM row highlight.
- Calls and puts grouped by strike.
- Summary metrics:
  - PCR
  - Max pain
  - ATM IV
  - Total CE OI
  - Total PE OI
  - Total volume
- ECharts:
  - OI by strike
  - IV by strike
  - volume by strike
- Lightweight chart:
  - underlying price panel when data exists.

Table columns:

```text
Call OI
Call OI Change
Call Volume
Call IV
Call LTP
Strike
Put LTP
Put IV
Put Volume
Put OI Change
Put OI
```

### Claim Verification

Route:

```text
/claims
```

Purpose:

- Verify market claims, rumors, official clarifications, and contradiction timelines.

Required table columns:

```text
Claim
Status
Evidence
Affected market
Next action
Confidence
Updated
```

Statuses:

```text
Verified
Disputed
Unclear
False
Watching
```

Use news extraction data when a dedicated claim API is unavailable.

### Alerts

Route:

```text
/alerts
```

Purpose:

- Explain triggered signals.

Alert card format:

```text
What happened
Why it matters
Affected entities
Confidence score
Risk score
Historical context
Related charts/pages
No buy/sell recommendation
```

Use `ngx-toastr` only for transient UI messages. The alerts page itself should use persistent cards/tables.

### Stock Intelligence

Routes:

```text
/stocks
/stocks/:symbol
```

Purpose:

- Stock intelligence brief, not just stock data.

Required sections on detail page:

- Bull case.
- Bear case.
- Key risks.
- Recent event chains.
- Related entities.
- Competitors.
- Sector context.
- Valuation snapshot.
- Technical levels.
- Institutional activity.
- Options positioning if F&O stock.
- News intelligence.
- Similar historical setups.

Use AG Grid for stock list/screener table.

### Screener

Routes:

```text
/screener
/screener/vcp
/screener/hawkes
/screener/volume
/screener/custom
```

Purpose:

- Preserve old screener categories but restyle using template cards and AG Grid.

Do not invent backend endpoints if unavailable. Implement empty states and service stubs where necessary.

### Backtest

Routes:

```text
/backtest
/backtest/strategy
/backtest/options
/backtest/stocks
/backtest/multi-asset
```

Purpose:

- Preserve existing page structure as product modules.
- Use coming-soon/empty-state cards if backend functionality is not available.

### Balancer

Routes:

```text
/balancer
/balancer/var
/balancer/pca
/balancer/correlation
/balancer/hedge
```

Purpose:

- Portfolio risk management area.

Required visuals:

- VaR and CVaR cards.
- PCA exposure chart.
- Correlation heatmap with ECharts.
- Hedge optimizer input card.

### Analytics

Route:

```text
/analytics
```

Purpose:

- Performance attribution and platform analytics.

Use cards/charts/tables only, no old placeholder blocks.

### Paper Trade

Route:

```text
/papertrade
```

Purpose:

- Preserve existing virtual trading workspace as a module page.

If real backend support is missing, show clear empty states.

### Profile

Route:

```text
/profile
```

Purpose:

- Current user account page.

Use:

- `AuthService.user`
- `/api/v1/users/me` for read/update when implemented.

Required:

- User identity card.
- Account info form.
- Password/security section.
- Sign-out button.

## 14. Shared Component Contracts

Create reusable components before building pages.

`AePageHeaderComponent` inputs:

```ts
eyebrow?: string;
title: string;
description?: string;
```

`AeCardComponent` inputs:

```ts
title?: string;
description?: string;
chip?: string;
```

`AeKpiCardComponent` inputs:

```ts
label: string;
value: string | number;
meta?: string;
icon: string;
tone?: 'info' | 'success' | 'warning' | 'danger' | 'neutral';
```

`AeBadgeComponent` inputs:

```ts
tone: 'info' | 'success' | 'warning' | 'alert' | 'danger' | 'neutral';
label: string;
```

`AeDataGridComponent` inputs:

```ts
rowData: unknown[];
columnDefs: ColDef[];
loading?: boolean;
emptyMessage?: string;
```

`AeChartCardComponent` inputs:

```ts
title: string;
description?: string;
chip?: string;
option: EChartsOption;
height?: number;
```

## 15. Chart Theme

Create `chart-theme.util.ts` with shared colors:

```ts
export const AE_CHART_COLORS = {
  navy: '#031326',
  blue: '#006DFF',
  signalBlue: '#009DFF',
  green: '#0F9F6E',
  orange: '#F59E0B',
  red: '#DC2626',
  grid: '#E2E8F0',
  muted: '#64748B',
  surface: '#FFFFFF'
};
```

All ECharts configs must use:

- White or transparent chart background.
- Muted axis labels.
- Soft grid lines.
- No gradient fills.
- No neon colors.
- No dark panels.

## 16. Toast Rules

Use toaster only for event feedback:

- Login failed.
- Signup failed.
- Password reset sent.
- Save profile success/failure.
- Pipeline started.
- Pipeline failed.
- Market WebSocket disconnected/reconnected.
- Option chain subscription success/failure.
- Data refresh success/failure.

Do not use toaster as a replacement for persistent alerts.

## 17. Data Loading Rules

Every data-driven page must have:

- Loading state.
- Empty state.
- Error state.
- Manual refresh action where useful.
- Timestamp or "last updated" when data is market-related.

Do not leave raw JSON visible in the UI except in developer/debug panels.

## 18. Migration Phases

### Phase 1 - Scaffold and Base System

- Create Angular app.
- Install dependencies.
- Copy logo/favicon assets.
- Create global SCSS token system from the template CSS.
- Configure Bootstrap, FontAwesome, ECharts, AG Grid, and Toastr.
- Create app shell, compact sidebar, and topbar with integrated market chips.
- Create auth page shell exception.
- Add route guard and interceptor.

Acceptance:

- `npm run build` succeeds.
- `/login` renders without shell.
- `/dashboard` redirects to `/login` when unauthenticated.
- After mocked auth state, shell renders with template styling.

### Phase 2 - Shared Components

- Build page header, card, KPI card, badge, chart card, data grid, loading, empty, and error state components.
- Add AG Grid light theme overrides.
- Add ECharts theme helper.

Acceptance:

- Dashboard can be composed without page-specific CSS duplication.
- Cards and tables match the static template.

### Phase 3 - Services and Auth

- Migrate `AuthService`, `MarketDataService`, `FnoService`, `GraphService`, and `NewsService`.
- Add `ToastService`.
- Add `NexusService`, `AdminMonitorService`, and `BrokerService` stubs with real endpoint base paths.
- Preserve JWT localStorage behavior.

Acceptance:

- Login/signup/reset flows compile and call correct endpoints.
- 401 clears session and redirects.
- Market data service fetches initial HTTP snapshot and connects WebSocket.

### Phase 4 - Core Intelligence Pages

- Build Dashboard.
- Build Kiyannet.
- Build Nexus.
- Build Entity Graph.
- Build Risk System.
- Build Claims.
- Build Alerts.

Acceptance:

- Kiyannet graph behavior from old frontend is preserved.
- Nexus no longer shows broker/generic connection copy.
- Dashboard follows template static page structure.

### Phase 5 - Market Workspaces

- Build Options pages.
- Build Stock Intelligence pages.
- Build Screener.
- Build Backtest.
- Build Balancer.
- Build Analytics.
- Build Paper Trade.
- Build Profile.

Acceptance:

- Option chain can load symbols, expiries, and chain rows.
- AG Grid renders option chain and screener tables.
- Profile reads current user and shows account data.

### Phase 6 - Polish and Hardening

- Remove duplicated page-level CSS.
- Remove old visual classes if migrated from current frontend.
- Fix Angular budget warnings.
- Fix CommonJS warnings where practical.
- Ensure mobile sidebar works.
- Check responsive cards/tables/charts.
- Add tests.

Acceptance:

- `npm run build` succeeds with no errors.
- No dark backgrounds or gradients exist in app styles.
- All protected routes are guarded.
- All pages have loading, empty, and error states.

## 19. Testing Checklist

Run:

```bash
npm run build
npm test
```

Manual checks:

- Login page renders without sidebar.
- Signup page renders without sidebar.
- Protected route redirects to login without token.
- Successful login stores token and user.
- User avatar shows initials.
- Logout clears session.
- Sidebar active state works.
- Mobile sidebar opens and closes.
- Topbar displays required live index chips from `/api/v1/market/data`; there is no second navbar or marketbar.
- WebSocket reconnect behavior does not crash the app.
- Dashboard charts resize on window resize.
- Kiyannet entity search loads a graph.
- Kiyannet entity click opens detail panel.
- Graph pipeline button triggers the API and shows toaster feedback.
- News filters load.
- News extraction detail loads.
- Option symbol search works.
- Expiry selector loads expiries.
- Option chain table groups calls/puts by strike.
- ATM strike is highlighted.
- AG Grid tables have light ArinEdge styling.
- Toasters appear for failures and successes.
- Mobile table overflow is usable.

Style checks:

```bash
rg -n "linear-gradient|radial-gradient|background:\\s*#0|background-color:\\s*#0|dark" src
```

Any match must be manually reviewed. Dark text colors like `#031326` are allowed. Dark full-page backgrounds are not allowed.

## 20. Known Current-State Notes

The existing Angular frontend currently builds successfully, but has:

- A style budget warning for `src/app/pages/expiry/chain/expiry-chain.scss`.
- A CommonJS optimization warning from `cytoscape-dagre`.

The rebuild should reduce page-specific SCSS and centralize styling in reusable global components.

## 21. Final Acceptance Criteria

The rebuild is complete when:

- The new Angular app is created in `arinedge_web`.
- The portal uses the template visual system globally.
- Auth and protected routing work.
- Existing functional areas are represented with new routes and shell.
- Dashboard, Kiyannet, Nexus, Options, Profile, and topbar market chips use real migrated services.
- Remaining modules have honest empty states or backend-ready service stubs.
- AG Grid, ECharts, lightweight-charts, Cytoscape, FontAwesome, Bootstrap, and Toastr are configured.
- `npm run build` succeeds.
- No dark full-page backgrounds or gradients are introduced.
- The UI language stays evidence-first and avoids buy/sell signal framing.
