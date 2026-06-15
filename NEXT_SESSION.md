# ArinEdge Frontend Handoff

Read this file first in the next session. It summarizes what is already built, the rules to preserve, and the files that matter most.

## Current State

- Angular standalone SPA is already scaffolded and building successfully.
- Current project root: `arinedge_web`
- Main app shell is implemented and stable.
- Backend API target is `https://api.arinedge.com`
- The old `claims` UI references have been removed from the active shell/pages.
- `npm run build` passes.

## Recent Changes Since Last Hand-off

- The routed Options page was rebuilt in `src/app/pages/options/options-page.component.ts/html/scss`.
- The Options route now renders a nine-tab intelligence workspace:
  - Chain
  - OI
  - Surface
  - Gamma
  - Calendar
  - Flow
  - Walls
  - Risk Radar
  - Strategy Lab
- The page now starts with an `Options Intelligence Control Deck`:
  - symbol selector
  - expiry selector
  - refresh button
  - interpreted snapshot metric tiles
  - helper chips for freshness, wall context, max pain, and PCR balance
- The Chain tab now has sticky header + sticky strike column, ATM/max-pain/wall markers, OI microbars, search, filters, and side intelligence panels.
- OI, Surface, Gamma, Calendar, Walls, Risk Radar, and Strategy Lab now use existing API fields plus frontend-derived analytics.
- The Flow tab is intentionally an empty-state shell because intraday snapshot history is not available in current frontend wiring.
- Strategy Lab now includes a leg composer, expiry payoff simulation, fit scoring, risk preview, and 36+ strategy templates. It does not place trades.
- The options chain table was simplified again:
  - no floating hover action menu remains in the chain rows
  - CE / Strike / PE stay on a single line
  - LTP and IV stay compact and readable
- Strike chart and alert interactions are still available through the modal flow.
- The options page now blocks pointer events on the background while a chart or alert modal is open, so hidden hover states do not keep changing the page behind the dialog.
- The modal backdrop is the only interactive layer when `activeModal` is set.
- The chain row hover flicker issue was addressed by removing the action menu overlay entirely.
- The live updates bell still opens the right drawer; the chat control remains hidden.

## Non-Negotiable Rules

- Use a light UI only.
- Never use dark full-page backgrounds.
- Never use gradients for the page background.
- Keep the shell compact, calm, and professional.
- Preserve the ArinEdge template look:
  - white surfaces
  - soft borders
  - navy text for authority
  - blue for active/primary states
- Do not redesign the whole app when a small shell/content change is requested.
- Do not break routes, auth, or backend service wiring.
- Keep sidebar navigation and header behavior isolated from page content whenever possible.

## Current Visual Direction

- Sidebar:
  - slim icon-first rail
  - compact labels under icons
  - no duplicate bottom utility actions unless explicitly requested
  - keep scrollbar subtle
- Top bar:
  - compact market chips
  - one live market session badge showing time and OPEN/CLOSED
  - `Nexus` alert ticker is currently used instead of a separate `Nexus Alerts` section
  - no extra quick-access nav items in the top bar
- Pages:
  - page wrappers should use `ae-section-title`
  - page titles should use `h3`
  - the `entity-graph`-style title block is the preferred heading pattern for all pages

## Important Files

### Shell and navigation

- [src/app/layout/app-shell.component.ts](/Users/madhusha/companies/arinedge/dev/portal/arinedge_web/src/app/layout/app-shell.component.ts)
- [src/app/layout/topbar.component.ts](/Users/madhusha/companies/arinedge/dev/portal/arinedge_web/src/app/layout/topbar.component.ts)
- [src/app/layout/sidebar.component.ts](/Users/madhusha/companies/arinedge/dev/portal/arinedge_web/src/app/layout/sidebar.component.ts)
- [src/app/layout/live-updates-panel.component.ts](/Users/madhusha/companies/arinedge/dev/portal/arinedge_web/src/app/layout/live-updates-panel.component.ts)
- [src/app/layout/quick-actions.component.ts](/Users/madhusha/companies/arinedge/dev/portal/arinedge_web/src/app/layout/quick-actions.component.ts)
- [src/app/layout/footer.component.ts](/Users/madhusha/companies/arinedge/dev/portal/arinedge_web/src/app/layout/footer.component.ts)
- [src/app/core/services/layout-state.service.ts](/Users/madhusha/companies/arinedge/dev/portal/arinedge_web/src/app/core/services/layout-state.service.ts)

### Routing and shared page template

- [src/app/app.routes.ts](/Users/madhusha/companies/arinedge/dev/portal/arinedge_web/src/app/app.routes.ts)
- [src/app/shared/components/simple-page.component.ts](/Users/madhusha/companies/arinedge/dev/portal/arinedge_web/src/app/shared/components/simple-page.component.ts)

### Key pages already converted

- [src/app/pages/dashboard/dashboard-page.component.ts](/Users/madhusha/companies/arinedge/dev/portal/arinedge_web/src/app/pages/dashboard/dashboard-page.component.ts)
- [src/app/pages/kiyannet/kiyannet-page.component.ts](/Users/madhusha/companies/arinedge/dev/portal/arinedge_web/src/app/pages/kiyannet/kiyannet-page.component.ts)
- [src/app/pages/nexus/nexus-page.component.ts](/Users/madhusha/companies/arinedge/dev/portal/arinedge_web/src/app/pages/nexus/nexus-page.component.ts)
- [src/app/pages/options/options-page.component.ts](/Users/madhusha/companies/arinedge/dev/portal/arinedge_web/src/app/pages/options/options-page.component.ts)
- [src/app/pages/options/options-page.component.html](/Users/madhusha/companies/arinedge/dev/portal/arinedge_web/src/app/pages/options/options-page.component.html)
- [src/app/pages/options/options-page.component.scss](/Users/madhusha/companies/arinedge/dev/portal/arinedge_web/src/app/pages/options/options-page.component.scss)
- [src/app/pages/profile/profile-page.component.ts](/Users/madhusha/companies/arinedge/dev/portal/arinedge_web/src/app/pages/profile/profile-page.component.ts)

### Options data files

- [src/app/shared/models/fno.types.ts](/Users/madhusha/companies/arinedge/dev/portal/arinedge_web/src/app/shared/models/fno.types.ts)
- [src/app/shared/services/fno.service.ts](/Users/madhusha/companies/arinedge/dev/portal/arinedge_web/src/app/shared/services/fno.service.ts)

### Shared styles

- [src/styles/_cards.scss](/Users/madhusha/companies/arinedge/dev/portal/arinedge_web/src/styles/_cards.scss)
- [src/styles/_charts.scss](/Users/madhusha/companies/arinedge/dev/portal/arinedge_web/src/styles/_charts.scss)
- [src/styles/_layout.scss](/Users/madhusha/companies/arinedge/dev/portal/arinedge_web/src/styles/_layout.scss)
- [src/styles/_typography.scss](/Users/madhusha/companies/arinedge/dev/portal/arinedge_web/src/styles/_typography.scss)
- [src/styles.scss](/Users/madhusha/companies/arinedge/dev/portal/arinedge_web/src/styles.scss)

## Current Layout Behavior

- Sidebar width is intentionally slim and fixed on desktop.
- The main content is offset to match the sidebar width.
- Mobile sidebar becomes a drawer.
- The top bar includes:
  - search
  - compact market chips
  - one session time badge
  - a `Nexus` alert ticker
  - profile button
- The bottom-right quick actions currently only keep the bell control visible; the chat control is hidden for now.

## Current Page Title Pattern

Use this pattern for new pages:

```html
<div class="ae-section-title">
  <p class="ae-eyebrow">Section Name</p>
  <h3>Page title</h3>
  <p class="ae-muted">One short supporting sentence.</p>
</div>
```

Avoid bringing back the older oversized `ae-section-head` layout unless specifically required.

## Typography Rules

- `ae-eyebrow` should stay slightly larger than the following title line.
- Page titles should be compact, not huge.
- Body copy should stay smaller than the eyebrow/title hierarchy.
- Shared card heading scale should remain close to the `entity-graph` page style.

## Chart And Table Rules

- Use ECharts for dashboard/Nexus visuals.
- Use AG Grid for dense table views.
- Keep tables light themed, never dark terminal themed.
- Keep chart cards and table cards visually compact.
- Existing charting packages available in the repo:
  - `echarts`
  - `ngx-echarts`
  - `lightweight-charts`
- The current Options route implementation uses scoped CSS/SVG-style visuals inside the page and does not introduce any new chart dependency.

## Current Shell Implementation Notes

- `src/app/layout/topbar.component.ts`
  - Market chips are compact and flatter.
  - Session badge shows time once and `OPEN` / `CLOSED`.
  - A static `Nexus` alert ticker shows sample signal alerts.
  - Severity colors are used on the alert ticker border.
- `src/app/layout/sidebar.component.ts`
  - Sidebar is icon-first with labels under icons.
  - Bottom utility actions were minimized and should stay restrained.
- `src/app/layout/live-updates-panel.component.ts`
  - Right drawer exists for live updates.
  - Items auto-size to content height.
- `src/app/pages/options/options-page.component.ts`
  - The route now owns the full Options Intelligence workspace.
  - Data still comes only from the existing `FnoService`.
  - Frontend-derived analytics now include:
    - ATM strike
    - DTE
    - PCR and PCR regime
    - max pain distance
    - total CE/PE OI
    - call / put walls
    - nearest wall above / below spot
    - OI balance
    - IV skew and ATM IV
    - pin risk
    - wall strength score
    - breakout pressure proxy
    - liquidity score
    - spread percent
    - freshness state
    - buildup classification
    - estimated gamma / delta exposure proxies
    - strategy fit score
  - Known backend gaps are surfaced as empty states instead of fake data:
    - intraday option-chain snapshots
    - PCR/IV history
    - IV rank / percentile
    - margin estimates
    - event-risk feed
    - deeper settlement metadata

## Important Methods / State

- `LayoutStateService`
  - `toggleSidebar()`
  - `openSidebar()`
  - `closeSidebar()`
  - `toggleRightPanel()`
  - `openRightPanel()`
  - `closeRightPanel()`
  - `hasBackdrop`
- `TopbarComponent`
  - Market data is pulled from `MarketDataService`.
  - Session time is formatted once in AM/PM.
  - Alerts are derived from a local sample array.
- `SimplePageComponent`
  - Shared template for `/entity-graph` and many placeholder routes.
  - Uses route data to render title/eyebrow/cards.

## Build Check

- Last known status: `npm run build` passes.
- Current note: `src/app/pages/options/options-page.component.scss` still emits the warning budget, but it is below the hard error threshold and the build succeeds.
- If anything changes in shell, styles, or shared templates, rebuild immediately.

## Next Session Workflow

1. Read this file.
2. Read `devplan.md` if you need the original rebuild scope.
3. Inspect the current shell files before editing.
4. Keep changes isolated unless the user explicitly asks for broader redesign.
5. Re-run `npm run build` after any non-trivial UI change.
