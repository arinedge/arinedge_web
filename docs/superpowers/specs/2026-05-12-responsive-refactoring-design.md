# Responsive Refactoring: ArinEdge Portal

## Overview

Complete responsive refactoring of the ArinEdge Angular application. The app currently uses Bootstrap 5 + Font Awesome + plain CSS with fixed dimensions, inline styles, empty component CSS files, and minimal responsive handling. The goal is a production-quality, fully responsive SaaS trading platform.

## Architecture

### Approach: SCSS + Bootstrap 5 Hybrid

- **Bootstrap 5** — grid system, display utilities, spacing, flex, table-responsive, collapse
- **SCSS** — design tokens, mixins, fluid typography, component-scoped styles, reusable utilities
- All component `.css` files renamed to `.scss`, restructured with nesting

### File Structure

```
src/
  styles/
    _variables.scss          design tokens (colors, spacing, shadows, radii, breakpoints)
    _breakpoints.scss        mobile-first breakpoint mixins (xs=0, sm=576, md=768, lg=992, xl=1200, xxl=1400)
    _typography.scss         fluid type scale using clamp()
    _utilities.scss          responsive helpers (flex, grid, spacing, visibility)
    _layout.scss             container system, page wrappers, auth-bg, footer
    _components.scss         shared component styles (card-premium, stat-card, table-premium, buttons, forms, badges, dropdown)
    _navbar.scss             navbar component styles
    _marketbar.scss          marketbar component styles
  styles.scss                @use all partials, global resets
  app/
    app.scss                 app shell styles
    auth/
      login.scss
      signup.scss
      forgot-password.scss
      reset-password.scss
    pages/
      dashboard/dashboard.scss
      screener/screener.scss
      screener/vcp/screener-vcp.scss
      ... (all component .scss files)
```

## Design System Tokens

### Colors (already defined, kept and extended)
- `--primary: #082140`, `--primary-dark`, `--primary-light`
- `--secondary: #F98822`, `--secondary-hover`
- `--danger`, `--success`
- Gray scale: `--gray-50` through `--gray-900`

### Breakpoints (Bootstrap-aligned)
```scss
$breakpoints: (
  'xs': 0,
  'sm': 576px,
  'md': 768px,
  'lg': 992px,
  'xl': 1200px,
  'xxl': 1400px,
);
```

### Fluid Typography
- Body: `clamp(0.875rem, 1vw + 0.5rem, 1rem)`
- H1: `clamp(1.5rem, 3vw + 0.5rem, 2.5rem)`
- H2: `clamp(1.25rem, 2.5vw + 0.25rem, 2rem)`
- H3: `clamp(1.1rem, 2vw + 0.25rem, 1.5rem)`
- Small: `clamp(0.7rem, 0.8vw + 0.3rem, 0.8rem)`

### Spacing Scale
- `$space-1: 0.25rem`, `$space-2: 0.5rem`, `$space-3: 0.75rem`, `$space-4: 1rem`, etc.
- All spacing via `rem`, no fixed pixels

## Layout Components

### Navbar
- **Current problems**: fixed height 52px, dropdown positioning uses manual transform, collapses at xl (1200px)
- **Fix**: `min-height` instead of fixed height, leverage Bootstrap collapse behavior, convert dropdown to Bootstrap dropdown pattern, ensure user section doesn't overflow on mobile
- **Mobile (< 768px)**: stacked nav, accordion dropdowns, full-width user section

### Marketbar
- **Current problems**: fixed height 34px, hidden horizontal scroll, hardcoded min-widths (9ch/8ch), too many items for small screens
- **Fix**: remove fixed height, `overflow-x: auto` with visible scrollbar or fade edges, collapse secondary items (ADV/DEC, FII/DII, SENTIMENT, STRESS) on < 576px, use `gap` instead of min-width
- **Mobile (< 576px)**: show only NIFTY, SENSEX, BANK NIFTY, VIX + market status; rest hidden or in expandable row

### Footer
- Already responsive via Bootstrap flex utilities. Minor polish: ensure social icons don't overlap on 320px.

### App Shell
- `min-height: 100vh` → `100dvh` with `@supports` fallback for mobile browser chrome

## Page-by-Page Plan

### Auth Pages

**Login**: Already responsive (simple card, max-width 400px). Move inline styles to SCSS. Replace `calc(100vh - 42px)` with `100dvh`.

**Signup** (critical fix):
- Left info panel (`col-md-6`) disappears on mobile
- Fix: on < 768px, show condensed hero strip at top instead of hiding
- Remove `min-height: 560px` (causes overflow on small viewports)
- Remove all inline styles, use SCSS classes
- Right form panel stacks below on mobile

**Forgot/Reset Password**: Same treatment as login. Already simple cards.

### Dashboard
- Stat cards (`col-6 col-md-3`): ensure text doesn't clip at 320px — use `clamp()` for stat values
- Chart placeholders: replace `style="height: 220px"` with `aspect-ratio: 16/9` + `min-height`
- Feature cards: responsive as-is with `col-md-4`

### Backtest
- **Form (4× col-md-3)**: on < 768px → 2 columns; on < 576px → single column
- Add `.table-responsive` wrapper
- Preserve `h-100` card pattern

### Options
- **Header**: inline strike/price/change/exp/buttons → on < 768px, wrap to 2 rows
- **Table (7 columns)**: add `.table-responsive` wrapper. On < 576px, consider card-based mobile layout

### Nexus
- Feature cards (`col-6 col-md-3`): responsive as-is
- Table: add `.table-responsive` wrapper

### Paper Trade
- Positions (`col-md-8`) + Account sidebar (`col-md-4`): stacks correctly on mobile
- Table: add `.table-responsive` wrapper
- Account card: ensure equity value doesn't overflow

### Profile
- Avatar card (`col-md-4`) + form (`col-md-8`): stacks correctly
- Form fields (`col-md-6`, `col-md-4`): add proper mobile stacking
- Password fields on < 576px: single column

### Screener / Balancer / Kiyannet / Analytics
- Grid layouts using Bootstrap columns — already responsive
- Stat cards: use `clamp()` for values
- "Coming soon" pages: ensure placeholders don't overflow

## Responsive Rules

### Tables
- ALL tables must be wrapped in `<div class="table-responsive">`
- Current tables missing wrappers: Nexus, Options, Paper Trade, Backtest, any sub-pages

### Cards & Placeholders
- No fixed heights: use `min-height` + `aspect-ratio` or relative units
- Chart placeholders: `min-height: 200px` with `aspect-ratio: 16/9`

### Forms
- On < 576px: all multi-column form rows become single column
- Buttons must remain touch-friendly (min 44px tap target)
- Inputs: `font-size: 16px` on mobile to prevent iOS zoom

### Navigation
- Burger menu collapses on xl (1200px) — appropriate for the number of nav items
- Mobile: stacked layout, full-width dropdown items
- User menu: full-width on mobile, separated by divider

## Quality Standards

### Target Breakpoints
320px, 375px, 425px, 768px, 820px, 1024px, 1280px, 1440px, 1920px

### What to Check
- No horizontal scroll at any breakpoint
- No clipped text or overflowing elements
- All interactive elements (buttons, links, form controls) touch-friendly
- Tables either scroll horizontally or use card layout on mobile
- Forms stack properly on small screens
- Navigation accessible on mobile
- Marketbar doesn't overflow
- Auth pages visible and usable on any viewport

### What to Preserve
- ALL existing functionality, routing, API calls, state management
- Auth flow (login, signup, password reset)
- All page content and data
- Angular standalone component architecture
- Bootstrap 5 + Font Awesome dependencies

## Non-Goals

- No feature additions or removals
- No API changes
- No state management refactoring
- No routing changes
- No business logic changes
- No converting "Coming soon" placeholders into real implementations
