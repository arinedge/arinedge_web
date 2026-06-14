---
title: "Institutional Editorial UI Redesign"
date: 2026-05-21
status: approved (post-expert-review)
version: 2.0
---

# ArinEdge UI Redesign — Institutional Editorial Design System

## Overview

Redesign the ArinEdge frontend using an institutional editorial design language inspired by premium financial media brands. Preserves existing brand colors (navy `#082140`, orange `#F98822`) while adopting structural patterns from institutional financial design: warm canvas, weight-400 editorial typography, pill/hairline shape language, and generous section rhythm.

## Scope

Full app rebrand: all 11 page modules, auth pages, layout chrome (navbar, marketbar, footer), and all shared components. No functional changes — purely visual restyling using the new design token system. Dark mode for trading pages is a future enhancement; the token system includes a `--canvas-trading` token reserved for this purpose.

---

## 1. Design Token System

### Colors

```
--primary:             #082140   (navy — CTAs, wordmark, active states)
--primary-dark:        #051830   (marketbar bg, nav hover)
--primary-light:       #0d3060   (button hover)
--secondary:           #F98822   (orange — accent, highlights)
--secondary-hover:     #e67a1e
--canvas:              #F7F4EF   (warm off-white page floor)
--surface-soft:        #FAF9F6   (band alternation)
--surface-strong:      #D8D3C6   (pill bg, search, secondary btns)
--ink:                 #1A1815   (display headings, emphasis)
--body:                #4A4742   (running text)
--muted:               #A09B90   (captions, footers, breadcrumbs)
--hairline:            #D4CFC4   (1px borders)
--surface-dark:        #1A1815   (dark hero bands)
--surface-dark-elev:   #2A2723   (cards on dark)
--on-primary:          #FFFFFF
--on-dark:             #F7F4EF
--on-dark-soft:        #A09B90
--semantic-up:         #43c773   (text only — never bg)
--semantic-down:       #fe0000   (text only — never bg)
```

### Typography

Font stack: Inter (headings + body), JetBrains Mono (tabular numbers).

| Token | Size | Weight | Ltr-Sp | Font | Use |
|-------|------|--------|--------|------|-----|
| display-xl | 64px | 400 | -1.6px | Inter | Hero headlines |
| display-lg | 52px | 400 | -1.3px | Inter | Section heads |
| display-md | 44px | 400 | -1px | Inter | CTA band heads |
| display-sm | 36px | 400 | -0.5px | Inter | Sub-section heads |
| title-lg | 32px | 400 | -0.4px | Inter | Page titles |
| title-md | 18px | 600 | 0 | Inter | Card titles |
| title-sm | 16px | 600 | 0 | Inter | List labels |
| body-md | 16px | 400 | 0 | Inter | Default body |
| body-strong | 16px | 700 | 0 | Inter | Emphasized body |
| body-sm | 14px | 400 | 0 | Inter | Footer body |
| caption | 13px | 400 | 0 | Inter | Captions |
| caption-strong | 12px | 600 | 0 | Inter | Badges |
| number-display | 16px | 500 | 0 | JetBrains Mono | Prices, changes |
| button | 16px | 600 | 0 | Inter | CTA pills |
| nav-link | 14px | 500 | 0 | Inter | Nav items |

Key principle: Display weight stays at 400. The single most distinctive choice — signals editorial calm rather than trading-platform urgency.

### Radii

| Token | Value | Use |
|-------|-------|-----|
| none | 0px | Reserved (unused) |
| xs | 4px | Tags |
| sm | 8px | Compact rows, nav hover |
| md | 12px | Form inputs |
| lg | 16px | Mid-size cards |
| xl | 24px | Feature cards, pricing tiers, product UI |
| pill | 100px | All CTAs, badges, search pills |
| full | 9999px | Icon circles, avatars |

No sharp corners on interactive elements.

### Spacing & Density Tiers

Existing 4/8/12/16/20/24/32/48px scale preserved. Three density tiers for different page types:

| Token | Editorial | Compact | Dense |
|-------|-----------|---------|-------|
| Section padding | 96px | 48px | 24px |
| Card interior pad | 32px | 20px | 12px |
| Card radius | xl (24px) | lg (16px) | sm (8px) |
| Row height | 56px | 44px | 36px |
| Font size (body) | 16px | 14px | 13px |

CSS classes: `.spacing-editorial` (default), `.spacing-compact` (trading pages), `.spacing-dense` (screener, options chain, nexus).

- **Marketing surfaces & auth**: `.spacing-editorial`
- **Dashboard, backtest, analytics**: `.spacing-compact`
- **Screener, options chain, nexus positions**: `.spacing-dense`

### Elevation

| Level | Treatment | Use |
|-------|-----------|-----|
| Flat | None | 80% of surfaces |
| Hairline | 1px `#D4CFC4` | Card outlines |
| Soft drop | `0 4px 12px rgba(0,0,0,0.04)` | Hovered cards only |

---

## 2. Layout & Grid

### Container
- **Max content width**: 1200px centered
- Hero bands: full-bleed
- New utility: `.container-coinbase` (`max-width: 1200px; margin: 0 auto`)

### Section Rhythm
Every major band gets 96px vertical padding. Three surface modes alternate:
1. **Canvas** (`bg-canvas`) — default editorial sections
2. **Soft band** (`bg-surface-soft`) — alternating sections
3. **Dark band** (`bg-surface-dark`) — full-bleed heroes and CTAs

### Grid Behavior
Keep Bootstrap 12-column grid. Card grids:
- Feature cards: 3-up → 2-up → 1-up
- Stat cards: 4-up → 2-up → 1-up
- Auth: 2-column split → single column

### Breakpoints
- Mobile: < 640px (hero 36px, 1-up)
- Tablet: 640-1024px (hero 44px, 2-up)
- Desktop: 1024-1280px (full hero, 3-up)
- Wide: > 1280px (content caps)

---

## 3. Component Library

### Buttons
Pill (100px) radius reserved for primary CTAs and hero CTAs only. Secondary/outline/ghost buttons use `sm` (8px) or `md` (12px) radius to preserve visual hierarchy.

| Variant | BG | Text | Border | Radius | Height |
|---------|-----|------|--------|--------|--------|
| `.btn-primary` | `#082140` | white | none | pill | 44px |
| `.btn-primary:hover` | `#0d3060` | white | — | — | — |
| `.btn-outline` | transparent | `#082140` | 1.5px `#082140` | md (12px) | 44px |
| `.btn-ghost` | transparent | `#082140` | none | sm (8px) | 44px |
| `.btn-cta` (hero) | `#082140` | white | none | pill | 56px |

Orange (`#F98822`) is reserved exclusively for the brand wordmark "Edge" and 1-2 strategic moments per page (e.g., "Execute Trade" on options page). It is NOT used as a generic secondary button color. Use `.btn-outline` as the default secondary action.

Disabled: opacity 0.5, cursor not-allowed, no hover effect.

### Cards
All cards: xl (24px) radius, 32px padding, 1px hairline border.

| Variant | BG | Extra | Use |
|---------|-----|-------|-----|
| `.card-default` | `#F7F4EF` | — | Feature cards, stat cards |
| `.card-elevated` | `#F7F4EF` | Soft shadow on hover | Interactive cards |
| `.card-dark` | `#2A2723` | — | Inside dark bands |

### Stat Cards
- Uppercase muted label (12px, 600, `#A09B90`)
- Large value (36px, 400, `#1A1815`)
- Change indicator: green `#43c773` / red `#fe0000`, body-sm
- Optional icon circle top-left (full radius, color-coded)

### Form Inputs
- md (12px) radius, 48px height, 1px hairline `#D4CFC4`
- Padding: 14px 16px
- Focus: 2px navy border + `rgba(8,33,64,0.06)` glow
- Search variant: pill (100px), `#D8D3C6` bg, no border

### Badges
- Pill (100px) radius, 12px/600/uppercase
- Default: `#D8D3C6` bg, `#1A1815` text
- Success: `rgba(67,199,115,0.1)` bg, `#43c773` text
- Warning: `rgba(249,136,34,0.1)` bg, `#F98822` text

### Navigation Items
- sm (8px) radius for hover/active bg
- Text: nav-link (14px/500)
- Active: `#082140` text + `rgba(8,33,64,0.06)` bg
- Touch targets: minimum 44px tap area on all interactive elements (nav links, dropdowns, table rows)

### Focus Indicators
Every interactive element (buttons, links, inputs, nav items) must have a visible `:focus-visible` style:
- Minimum: 2px solid `#082140` outline with 2px offset
- Buttons: `outline: 2px solid #082140; outline-offset: 2px;`
- Form inputs: existing 2px navy border focus style covers this
- Nav links: `box-shadow: 0 0 0 2px #082140; border-radius: 8px;`

---

## 4. Layout Chrome

### Navbar
- Height: 64px
- Background: `#F7F4EF` (warm white) — add CSS variable for dark variant
- Brand: navy "Arin" + orange "Edge" — 18px/800
- Links: `#4A4742` body → `#082140` active/hover
- Not authenticated: "Sign in" ghost link, "Get started" navy pill
- Authenticated: user avatar circle (orange gradient, 32px), name, notification bell
- Hamburger breakpoint: 768px
- Slide-down menu matches navbar bg

### Marketbar
- Keep dark band `#051830` (navy-dark)
- Preserve: indices (NIFTY, SENSEX, BANK NIFTY, VIX), FII/DII flows, sentiment gauge, stress indicator, clock, market status
- Typography: Inter, JetBrains Mono for numbers
- Compact height: 34px

### Footer
- Background: transparent on canvas
- 6-column link list at desktop → 2-column at mobile
- Text: `#A09B90` muted, caption
- Social icons: full (9999px) radius, hover fill
- Legal band: same muted color, border-top hairline

---

## 5. Page Patterns

### Auth Pages (optimized for conversion)
- **Login**: Center card (max 420px), warm canvas bg, navy icon circle, email + password fields only, navy pill submit ("Sign in"). "Forgot password?" link. "Don't have an account?" CTA below.
- **Signup**: Two-column split. Left: brand info panel with value props. Right: form card. Stack vertically on mobile (form first, brand info below).
- **Form fields (reduced from 6 to 3)**: Full name, Email, Password (with show/hide toggle + strength indicator). Username and Confirm password removed. Mobile number deferred to post-signup.
- **Trust signals**: "Free forever. No credit card needed." line between form and submit button. "Trusted by 5,000+ active traders" social proof counter above CTA.
- **CTA copy**: "Start analyzing markets for free" instead of "Create account."
- Both: no background image, card uses xl radius + hairline.

### Trading Pages (density-tiered)

Applied to all 11 modules with density tier appropriate to each page:

**`.spacing-editorial` pages** (default): Dashboard, Profile
- Page header: title-lg (32px/400) + optional muted subtitle
- Content: warm canvas cards with xl radius, 32px padding
- Charts: card with hairline, dashed placeholder zone

**`.spacing-compact` pages** (48px section, 20px card pad): Backtest, Analytics, Paper Trade, Options (overview), Expiry (overview), Balancer, Kiyannet
- Page header: title-md (18px/600)
- Content: cards with lg (16px) radius, 20px padding
- Tables: hairline row dividers, uppercase header labels (caption-strong)

**`.spacing-dense` pages** (24px section, 12px card pad): Screener, Options Chain, Nexus Positions
- Page header: title-sm (16px/600) — compact
- Content: cards with sm (8px) radius, 12px padding — or flat rows on raw canvas
- Tables: sticky first column + sticky header for horizontal scroll (`.table-responsive-sticky`)

---

## 6. Implementation Plan (9 Steps)

### Step 1: SCSS Tokens
Replace `_variables.scss` with new color palette. Fix `#E5E0D5` contrast → `#D8D3C6`. Add radius tokens, density tier map, `$font-mono`. Add `$white: #FFFFFF` and rename old `$white` → `$canvas`. Keep file structure.

### Step 2: Typography System
Replace `_typography.scss` with Inter/JetBrains Mono type scale. Use utility classes (`.display-xl`, `.title-md`) instead of element selectors for weight control. Update `index.html` font imports: add `<link rel="preload">` for Inter, remove Space Grotesk + Roboto. Update `styles.scss` root CSS variables.

### Step 3: Shape System & Focus Indicators
Update radii. Pill only for primary CTAs and badges — secondary uses md (12px), ghost uses sm (8px). Add `:focus-visible` styles (2px navy outline + 2px offset) to all interactive elements.

### Step 4: Component Library
Split `_components.scss` into partials: `_buttons.scss`, `_cards.scss`, `_forms.scss`, `_badges.scss`, `_tables.scss`. Add density tier classes (`.spacing-editorial`, `.spacing-compact`, `.spacing-dense`). Add `.table-responsive-sticky` for mobile. Remove btn-success/btn-danger (semantic text colors only), old card-premium.

### Step 5: Layout Chrome
- `navbar.ts/html/scss`: Warm white bg, 64px height, updated brand colors, min-height 44px touch targets
- `marketbar.ts/html/scss`: Keep dark bg, update typography, scroll-snap mobile strip
- `app.html`: Update footer to warm light variant
- `_layout.scss`: Update footer-premium to transparent, remove auth-bg background image

### Step 6: Auth Pages
- `login.html/scss`: Editorial card, email + password only, "Start analyzing markets for free" CTA, trust signals
- `signup.html/scss`: Split layout, 3 fields (name/email/password), password strength indicator, no username/confirm/defer mobile. Social proof counter. Form-first on mobile.

### Step 7: Dashboard Page
Migrate to new component classes. Apply `.spacing-editorial` tier. Update stat cards to show action-oriented metrics (Backtests Run, Strategies Created, Signals Detected) instead of empty funded-account stats.

### Step 8: Trading Pages (density-tiered)
- `.spacing-compact`: Backtest, Analytics, Paper Trade, Options, Expiry, Balancer, Kiyannet
- `.spacing-dense`: Screener, Options Chain, Nexus Positions
- All pages: page header pattern, density-appropriate card/padding, sticky scroll tables

### Step 9: Visual QA
Smoke test all pages. Verify font loading (no FOUT at display sizes). Verify touch targets (44px min). Verify focus-visible on all interactive elements. Deploy.

---

## 7. Responsive Breakdown

| Breakpoint | Nav | Hero h1 | Grid | Cards |
|-----------|-----|---------|------|-------|
| < 640px | Hamburger | 36px | 1-up | Single column |
| 640-1024px | Hamburger | 44px | 2-up | 2 columns |
| 1024-1280px | Full | 52px | 3-up | 3 columns |
| > 1280px | Full | 64px | 3-up | 3 columns, capped |

---

## 8. Do's and Don'ts

### Do
- Keep display weight at 400
- Use pill radius for primary CTAs and badges only — secondary uses md/sm
- Reserve navy for primary CTAs and brand wordmark
- Reserve orange exclusively for the wordmark "Edge" and 1-2 strategic moments per page
- Render all tabular numbers in JetBrains Mono
- Use hairline borders over shadows
- Alternate canvas/soft/dark band rhythm
- Apply density tier appropriate to page type (editorial/compact/dense)
- Add `:focus-visible` styles to every interactive element
- Use `min-height: 44px` for all touch targets

### Don't
- Don't add a third brand color
- Don't bold display copy
- Don't use semantic green/red as background fills
- Don't mix display and body fonts in the same headline
- Don't use sharp (0px) corners on interactive elements
- Don't add decorative shadow tiers beyond the single soft drop
- Don't use orange as a generic secondary CTA color
- Don't apply editorial (96px) spacing to data-heavy trading pages
