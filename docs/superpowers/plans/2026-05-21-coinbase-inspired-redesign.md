# Coinbase-Inspired UI Redesign — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebrand ArinEdge frontend with institutional editorial design language — warm white canvas, Inter/JetBrains Mono typography, density-tiered spacing, pill-primary-only buttons — while preserving existing navy+orange brand colors.

**Architecture:** Incremental token swap: replace SCSS variables → typography → radii → component library → layout chrome → auth pages → trading pages. Each step is independently buildable and verifiable by diffing the running app.

**Tech Stack:** Angular 21, SCSS, Bootstrap 5 (kept for grid), Inter + JetBrains Mono fonts

---

## File Structure

**Modified (SCSS foundation):**
- `frontend/src/styles/_variables.scss` — Colors, radii, spacing, density tiers
- `frontend/src/styles/_typography.scss` — Inter/JetBrains Mono type scale
- `frontend/src/styles/_buttons.scss` — Button variants (pill primary, md outline, sm ghost)
- `frontend/src/styles/_cards.scss` — Card variants + density tier classes
- `frontend/src/styles/_forms.scss` — Form inputs, focus-visible, search pill
- `frontend/src/styles/_badges.scss` — Pill badges with color variants
- `frontend/src/styles/_tables.scss` — Table styling, responsive sticky helper
- `frontend/src/styles/_components.scss` — Barrel import for all partials
- `frontend/src/styles/_utilities.scss` — Section spacing, container helpers, surface/text utilities
- `frontend/src/styles/_layout.scss` — Footer, auth-bg removal
- `frontend/src/styles/_navbar.scss` — Warm white navbar, focus-visible, touch targets
- `frontend/src/styles/_marketbar.scss` — Typography update, scroll-snap mobile
- `frontend/src/styles.scss` — Root CSS variables, font imports, @use for new partials

**Modified (entry):**
- `frontend/src/index.html` — Font CDN links

**Modified (layout chrome):**
- `frontend/src/app/layout/navbar.html` — Updated classes, brand colors
- `frontend/src/app/layout/navbar.scss` — Component-specific overrides
- `frontend/src/app/layout/marketbar.html` — Typography class updates
- `frontend/src/app/app.html` — Footer markup

**Modified (pages):**
- `frontend/src/app/auth/login.html` — Editorial card layout
- `frontend/src/app/auth/login.scss` — Component-specific
- `frontend/src/app/auth/signup.html` — Split layout
- `frontend/src/app/auth/signup.scss` — Component-specific
- `frontend/src/app/pages/dashboard/dashboard.html` — New component classes
- Various page modules — component class migration

---

**Post-expert-review additions:**
- All button variants: `.btn-secondary` removed (orange reserved for strategic moments). Default secondary is `.btn-outline` with md radius (not pill). Pill radius only on `.btn-primary` and `.btn-cta`.
- Density tier classes: `.spacing-editorial`, `.spacing-compact`, `.spacing-dense` with SCSS maps.
- `$surface-strong` changed from `#E5E0D5` → `#D8D3C6` (contrast fix).
- `_components.scss` split into `_buttons.scss`, `_cards.scss`, `_forms.scss`, `_badges.scss`, `_tables.scss`.
- Focus-visible styles added to all interactive elements.
- Signup reduced to 3 fields (name/email/password), trust signals, improved CTA copy.
- Font preloading via `<link rel="preload">` for Inter.

### Task 1: Update SCSS Tokens (Colors, Radii, Spacing, Density)

**Files:**
- Modify: `frontend/src/styles/_variables.scss`

- [ ] **Step 1: Replace color palette and add new tokens**

Write the complete updated `_variables.scss`:

```scss
// ─── Brand Colors ───
$primary:          #082140;
$primary-dark:     #051830;
$primary-light:    #0d3060;
$secondary:        #F98822;
$secondary-hover:  #e67a1e;

// ─── Semantic Colors ───
$danger:           #fe0000;
$success:          #43c773;

// ─── Surface Colors ───
$canvas:           #F7F4EF;
$canvas-trading:   #F7F4EF;   // Reserved for future dark mode: #1A1A1E
$surface-soft:     #FAF9F6;
$surface-strong:   #D8D3C6;   // Fixed contrast: was #E5E0D5 (3.8:1), now ~4.8:1
$ink:              #1A1815;
$body:             #4A4742;
$muted:            #A09B90;
$hairline:         #D4CFC4;
$white:            #FFFFFF;   // True white for on-primary
$surface-dark:     #1A1815;
$surface-dark-elev:#2A2723;
$on-primary:       #FFFFFF;
$on-dark:          #F7F4EF;
$on-dark-soft:     #A09B90;

// ─── Radius System ───
$radius-xs:   4px;
$radius-sm:   8px;
$radius-md:   12px;
$radius-lg:   16px;
$radius-xl:   24px;
$radius-pill: 100px;
$radius-full: 9999px;

// ─── Shadows (single tier) ───
$shadow-sm: 0 1px 2px rgba(0,0,0,0.04);
$shadow-hover: 0 4px 12px rgba(0,0,0,0.04);

// ─── Spacing ───
$space-1:  0.25rem;
$space-2:  0.5rem;
$space-3:  0.75rem;
$space-4:  1rem;
$space-5:  1.25rem;
$space-6:  1.5rem;
$space-8:  2rem;
$space-10: 2.5rem;
$space-12: 3rem;
$space-section: 6rem; // 96px
$space-card-pad: 2rem; // 32px

// ─── Layout ───
$navbar-height:    64px;
$marketbar-height: 34px;

// ─── Fonts ───
$font-display: 'Inter', sans-serif;
$font-body:    'Inter', sans-serif;
$font-mono:    'JetBrains Mono', monospace;

// ─── Density Tiers ───
$density: (
  editorial: (section: 96px, card-pad: 32px, radius: $radius-xl, row: 56px, font: 1rem),
  compact:   (section: 48px, card-pad: 20px, radius: $radius-lg, row: 44px, font: 0.875rem),
  dense:     (section: 24px, card-pad: 12px, radius: $radius-sm, row: 36px, font: 0.8125rem),
);
```

- [ ] **Step 2: Verify build**

Run: `cd frontend && npx ng build`
Expected: Build succeeds (may show deprecation warnings, no errors)

- [ ] **Step 3: Commit**

```bash
git add frontend/src/styles/_variables.scss
git commit -m "feat: update SCSS tokens with new brand colors, radii, spacing"
```

---

### Task 2: Update Typography System

**Files:**
- Modify: `frontend/src/styles/_typography.scss`
- Modify: `frontend/src/index.html`

- [ ] **Step 1: Replace typography system**

Write the complete `_typography.scss`:

```scss
@use 'sass:map';
@use 'variables' as *;

// Coinbase-inspired type scale — Inter weight 400 for display
$type-scale: (
  'display-xl': clamp(2.25rem, 1.8rem + 2.5vw, 4rem),     // 36-64px
  'display-lg': clamp(2rem, 1.6rem + 2vw, 3.25rem),         // 32-52px
  'display-md': clamp(1.75rem, 1.4rem + 1.5vw, 2.75rem),    // 28-44px
  'display-sm': clamp(1.5rem, 1.2rem + 1.2vw, 2.25rem),     // 24-36px
  'title-lg':   clamp(1.25rem, 1rem + 1vw, 2rem),           // 20-32px
  'title-md':   1.125rem,   // 18px
  'title-sm':   1rem,       // 16px
  'body-md':    1rem,       // 16px
  'body-strong': 1rem,      // 16px
  'body-sm':    0.875rem,   // 14px
  'caption':    0.8125rem,  // 13px
  'caption-strong': 0.75rem, // 12px
  'number-display': 1rem,   // 16px
  'button':     1rem,       // 16px
  'nav-link':   0.875rem,   // 14px
);

@each $token, $size in $type-scale {
  .text-#{$token} {
    font-size: $size;
  }
}

// Display tokens — weight 400, negative letter-spacing
h1, .h1, .display-xl {
  font-size: map.get($type-scale, 'display-xl');
  font-weight: 400;
  letter-spacing: -0.02em;
  font-family: $font-display;
  color: $ink;
}

h2, .h2, .display-lg {
  font-size: map.get($type-scale, 'display-lg');
  font-weight: 400;
  letter-spacing: -0.015em;
  font-family: $font-display;
  color: $ink;
}

h3, .h3, .display-md {
  font-size: map.get($type-scale, 'display-md');
  font-weight: 400;
  letter-spacing: -0.01em;
  font-family: $font-display;
  color: $ink;
}

h4, .h4, .display-sm {
  font-size: map.get($type-scale, 'display-sm');
  font-weight: 400;
  letter-spacing: -0.005em;
  font-family: $font-display;
  color: $ink;
}

h5, .h5, .title-lg {
  font-size: map.get($type-scale, 'title-lg');
  font-weight: 400;
  letter-spacing: -0.005em;
  font-family: $font-display;
  color: $ink;
}

h6, .h6, .title-md {
  font-size: map.get($type-scale, 'title-md');
  font-weight: 600;
  font-family: $font-body;
  color: $ink;
}
```

- [ ] **Step 2: Update font imports in index.html with preload**

Edit `frontend/src/index.html`. Replace the existing font links:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preload" href="https://fonts.googleapis.com/css2?family=Inter:wght@400..700&display=swap" as="style">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500&display=swap" rel="stylesheet">
```

Remove Space Grotesk and Roboto links.

- [ ] **Step 3: Update root CSS variables in styles.scss**

Edit `frontend/src/styles.scss`. Update the `:root` block to remove old font variables and update references to match new variable names. Remove `--font-space-grotesk` and `--font-roboto`. Update the `body` font-family to use `$font-body` (Inter).

- [ ] **Step 4: Verify build**

Run: `cd frontend && npx ng build`
Expected: Build succeeds

- [ ] **Step 5: Commit**

```bash
git add frontend/src/styles/_typography.scss frontend/src/index.html frontend/src/styles.scss
git commit -m "feat: replace typography with Inter/JetBrains Mono display system"
```

---

### Task 3: Update Shape System

**Files:**
- Modify: `frontend/src/styles/_variables.scss` (already done in Task 1)
- All SCSS files that reference old radius variables

- [ ] **Step 1: Update radius references in _components.scss**

Edit `frontend/src/styles/_components.scss`. Replace all `$radius-sm`, `$radius-md`, `$radius-lg`, `$radius-xl` references:
- Buttons: `border-radius: $radius-pill;`
- Cards: `border-radius: $radius-xl;`
- Form inputs: `border-radius: $radius-md;`
- Badges: `border-radius: $radius-pill;`
- Feature icons: `border-radius: $radius-md;`
- Dropdowns: `border-radius: $radius-md;`

- [ ] **Step 2: Update radius references in _navbar.scss**

Edit `frontend/src/styles/_navbar.scss`. Replace `$radius-sm` with `$radius-sm` (stays same — 8px for nav items). Update `.user-btn` to use `$radius-pill` instead of `100px`.

- [ ] **Step 3: Update radius references in _layout.scss**

Edit `frontend/src/styles/_layout.scss`. Update footer social icons to use `$radius-full`.

- [ ] **Step 4: Verify build**

Run: `cd frontend && npx ng build`
Expected: Build succeeds

- [ ] **Step 5: Commit**

```bash
git add frontend/src/styles/_components.scss frontend/src/styles/_navbar.scss frontend/src/styles/_layout.scss
git commit -m "feat: update radius system to pill/xl/full tokens"
```

---

### Task 4: Rewrite Component Library (Split into Partials)

**Files:**
- Modify: `frontend/src/styles/_components.scss` (becomes barrel import)
- Create: `frontend/src/styles/_buttons.scss`
- Create: `frontend/src/styles/_cards.scss`
- Create: `frontend/src/styles/_forms.scss`
- Create: `frontend/src/styles/_badges.scss`
- Create: `frontend/src/styles/_tables.scss`
- Modify: `frontend/src/styles.scss` (add @use for new partials)

- [ ] **Step 0: Split _components.scss into domain partials**

Create 5 new partials in `frontend/src/styles/`:
- `_buttons.scss` — all button variants
- `_cards.scss` — card-default, card-elevated, card-dark, stat-card, density classes
- `_forms.scss` — form-input, form-input-pill, form-label, search
- `_badges.scss` — badge, badge-default, badge-success, badge-warning
- `_tables.scss` — table-coinbase, table-responsive-sticky

Update `_components.scss` to be a barrel:
```scss
@use 'buttons';
@use 'cards';
@use 'forms';
@use 'badges';
@use 'tables';
```

Update `styles.scss` to keep `@use 'styles/components' as *;` (barrel forwards all partials).

- [ ] **Step 1: Write _buttons.scss**

Replace the content with new button, card, input, and badge component styles. Keep the file structure organized by component:

**Buttons section:**
```scss
// ─── Buttons — Pill for primary only, md/sm for others ───
.btn {
  font-family: $font-body;
  font-size: 1rem;
  font-weight: 600;
  line-height: 1.15;
  padding: 0.75rem 1.25rem;
  height: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  border: none;
  transition: all 0.2s ease;
  cursor: pointer;

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    pointer-events: none;
  }

  &:focus-visible {
    outline: 2px solid $primary;
    outline-offset: 2px;
  }
}

.btn-primary {
  background-color: $primary;
  color: $on-primary;
  border-radius: $radius-pill;
  box-shadow: 0 2px 8px rgba(8,33,64,0.15);

  &:hover {
    background-color: $primary-light;
    box-shadow: 0 4px 16px rgba(8,33,64,0.25);
  }
}

.btn-cta {
  @extend .btn-primary;
  height: 56px;
  padding: 1rem 2rem;
  font-size: 1.125rem;
}

.btn-outline {
  background: transparent;
  color: $primary;
  border: 1.5px solid $primary;
  border-radius: $radius-md;

  &:hover {
    background: rgba(8,33,64,0.06);
  }
}

.btn-ghost {
  background: transparent;
  color: $primary;
  padding: 0.75rem 0.5rem;
  border-radius: $radius-sm;

  &:hover {
    color: $primary-light;
    background: rgba(8,33,64,0.04);
  }
}

.btn-sm {
  height: 36px;
  padding: 0.5rem 1rem;
  font-size: 0.875rem;
}
```

**Cards section:**
```scss
// ─── Cards — xl radius, hairline border ───
.card-coinbase {
  background: $canvas;
  border: 1px solid $hairline;
  border-radius: $radius-xl;
  padding: $space-card-pad;
  transition: all 0.2s ease;

  &.elevated:hover {
    box-shadow: $shadow-hover;
    border-color: darken($hairline, 5%);
  }

  &.dark {
    background: $surface-dark-elev;
    border-color: transparent;
    color: $on-dark;
  }
}
```

**Stat card:**
```scss
.stat-card {
  background: $canvas;
  border: 1px solid $hairline;
  border-radius: $radius-xl;
  padding: $space-card-pad;
  transition: all 0.2s ease;

  &:hover {
    box-shadow: $shadow-hover;
  }

  .stat-label {
    font-size: 0.75rem;
    font-weight: 600;
    color: $muted;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    margin-bottom: $space-1;
  }

  .stat-value {
    font-size: map.get($type-scale, 'display-sm');
    font-weight: 400;
    color: $ink;
    letter-spacing: -0.005em;
    line-height: 1.1;
    margin-bottom: $space-1;
  }

  .stat-change {
    font-size: 0.875rem;
    font-weight: 500;
  }
}
```

**Form inputs:**
```scss
// ─── Form Inputs — md radius, hairline ───
.form-input {
  border: 1px solid $hairline;
  border-radius: $radius-md;
  padding: 0.875rem 1rem;
  font-size: 1rem;
  height: 48px;
  background: $canvas;
  color: $ink;
  transition: all 0.2s ease;
  width: 100%;

  &:focus {
    border-color: $primary;
    box-shadow: 0 0 0 3px rgba(8,33,64,0.06);
    outline: none;
  }

  &::placeholder {
    color: $muted;
  }
}

.form-input-pill {
  border-radius: $radius-pill;
  background: $surface-strong;
  border: none;
  height: 44px;
  padding: 0.75rem 1.25rem;
  font-size: 1rem;

  &:focus {
    background: $canvas;
    border: 1px solid $primary;
  }
}

.form-label {
  font-size: 0.875rem;
  font-weight: 600;
  color: $body;
  margin-bottom: $space-1;
}
```

**Badges:**
```scss
// ─── Badges — pill, uppercase ───
.badge {
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  padding: 0.25em 0.75em;
  border-radius: $radius-pill;
  display: inline-flex;
  align-items: center;
}

.badge-default {
  background: $surface-strong;
  color: $ink;
}

.badge-success {
  background: rgba(67,199,115,0.1);
  color: $success;
}

.badge-warning {
  background: rgba(249,136,34,0.1);
  color: $secondary;
}

.badge-danger {
  background: rgba(254,0,0,0.1);
  color: $danger;
}
```

**Tables:**
```scss
// ─── Tables — hairline rows ───
.table-coinbase {
  width: 100%;
  border-collapse: collapse;

  thead th {
    font-size: 0.75rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: $muted;
    padding: 0.75rem 1rem;
    text-align: left;
    border-bottom: 1px solid $hairline;
  }

  tbody td {
    padding: 0.75rem 1rem;
    font-size: 0.875rem;
    color: $body;
    border-bottom: 1px solid $hairline;
  }

  tbody tr:last-child td {
    border-bottom: none;
  }

  tbody tr:hover {
    background: $surface-soft;
  }
}
```

- [ ] **Step 2: Add section spacing and container utilities to _utilities.scss**

Edit `frontend/src/styles/_utilities.scss`, append:

```scss
// ─── Section spacing (96px editorial rhythm) ───
.section-band {
  padding: $space-section 0;
}

.section-band-sm {
  padding: ($space-section * 0.5) 0;
}

// ─── Container ───
.container-coinbase {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 clamp(0.75rem, 2vw, 1.5rem);
}

// ─── Background surface classes ───
.bg-canvas { background-color: $canvas; }
.bg-surface-soft { background-color: $surface-soft; }
.bg-surface-dark { background-color: $surface-dark; }
.bg-surface-dark-elev { background-color: $surface-dark-elev; }

// ─── Text color classes ───
.text-ink { color: $ink; }
.text-body { color: $body; }
.text-muted { color: $muted; }
.text-on-dark { color: $on-dark; }
.text-on-dark-soft { color: $on-dark-soft; }
.text-primary { color: $primary; }
.text-secondary { color: $secondary; }
.text-up { color: $success; }
.text-down { color: $danger; }
```

- [ ] **Step 3: Verify build**

Run: `cd frontend && npx ng build`
Expected: Build succeeds

- [ ] **Step 4: Commit**

```bash
git add frontend/src/styles/_components.scss frontend/src/styles/_utilities.scss
git commit -m "feat: rewrite component library with Coinbase-inspired patterns"
```

---

### Task 5: Update Layout Chrome (Navbar, Marketbar, Footer)

**Files:**
- Modify: `frontend/src/styles/_navbar.scss`
- Modify: `frontend/src/styles/_marketbar.scss`
- Modify: `frontend/src/styles/_layout.scss`
- Modify: `frontend/src/app/layout/navbar.html`
- Modify: `frontend/src/app/layout/navbar.scss`
- Modify: `frontend/src/app/layout/marketbar.html`
- Modify: `frontend/src/app/layout/marketbar.scss`
- Modify: `frontend/src/app/app.html`
- Modify: `frontend/src/app/app.scss`
- Modify: `frontend/src/styles.scss` (if needed)

- [ ] **Step 1: Restyle navbar to warm white (SCSS)**

Rewrite `frontend/src/styles/_navbar.scss`:

```scss
@use 'variables' as *;
@use 'breakpoints' as *;

.navbar-coinbase {
  background: $canvas;
  height: $navbar-height;
  border-bottom: 1px solid $hairline;
  padding: 0;
}

.navbar-brand-coinbase {
  font-size: 1.25rem;
  font-weight: 800;
  color: $primary !important;
  letter-spacing: -0.03em;
  padding: 0;
  text-decoration: none;

  .brand-accent {
    color: $secondary;
  }
}

.nav-list {
  display: flex;
  align-items: center;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.nav-item {
  position: relative;
}

.nav-link {
  display: flex !important;
  align-items: center;
  gap: 0.35rem;
  color: $body !important;
  font-size: 0.875rem;
  font-weight: 500;
  padding: 0.5rem 0.75rem;
  border-radius: $radius-sm;
  transition: all 0.2s ease;
  text-decoration: none !important;

  i {
    font-size: 0.85rem;
    width: 16px;
    text-align: center;
  }

  &:hover {
    color: $primary !important;
    background: rgba(8,33,64,0.06);
  }

  &.active {
    color: $primary !important;
    background: rgba(8,33,64,0.06);
  }
}

.nav-link-dropdown {
  cursor: default;
}

.nav-chevron {
  font-size: 0.5rem !important;
  width: auto !important;
  margin-left: 0.15rem;
  opacity: 0.4;
}

.nav-dropdown {
  position: absolute;
  top: 100%;
  left: 50%;
  transform: translateX(-50%) translateY(4px);
  min-width: 240px;
  opacity: 0;
  visibility: hidden;
  transition: all 0.15s ease;
  z-index: 1000;
  padding-top: 8px;

  &.show {
    opacity: 1;
    visibility: visible;
    transform: translateX(-50%) translateY(0);
  }
}

.nav-dropdown-inner {
  background: $canvas;
  border: 1px solid $hairline;
  border-radius: $radius-md;
  box-shadow: $shadow-hover;
  padding: 0.35rem;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.nav-dropdown-item {
  display: flex;
  flex-direction: column;
  gap: 1px;
  padding: 0.55rem 0.75rem;
  border-radius: $radius-sm;
  text-decoration: none;
  transition: all 0.2s ease;

  &:hover {
    background: $surface-soft;
  }
}

.nav-dropdown-label {
  font-size: 0.875rem;
  font-weight: 600;
  color: $ink;
}

.nav-dropdown-desc {
  font-size: 0.75rem;
  font-weight: 400;
  color: $muted;
  line-height: 1.3;
}

.btn-signin-nav {
  color: $body;
  font-size: 0.875rem;
  font-weight: 500;
  padding: 0.5rem 0.75rem;
  text-decoration: none;
  transition: all 0.2s ease;

  &:hover {
    color: $primary;
  }
}

.btn-signup-nav {
  background: $primary;
  color: $on-primary !important;
  font-size: 0.875rem;
  font-weight: 600;
  padding: 0.5rem 1.25rem;
  border-radius: $radius-pill;
  text-decoration: none;
  transition: all 0.2s ease;

  &:hover {
    background: $primary-light;
  }
}

.navbar-end {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding-left: 1rem;
  margin-left: 0.5rem;
  border-left: 1px solid $hairline;
}

.user-btn {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.15rem 0.5rem 0.15rem 0.15rem !important;
  border-radius: $radius-pill;
  border: 1px solid $hairline;
  background: transparent;
  transition: all 0.2s ease;
  text-decoration: none;

  &:hover {
    background: $surface-soft;
  }
}

.user-avatar {
  width: 32px;
  height: 32px;
  border-radius: $radius-full;
  background: linear-gradient(135deg, $secondary, $secondary-hover);
  color: $on-primary;
  font-weight: 700;
  font-size: 0.8rem;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.user-name-label {
  font-size: 0.8rem;
  font-weight: 500;
  color: $ink;
  max-width: 100px;
  overflow: hidden;
  text-overflow: ellipsis;
}

.user-chevron {
  font-size: 0.55rem;
  color: $muted;
}

.notification-btn {
  position: relative;
  background: none;
  border: none;
  padding: 0.5rem;
  border-radius: $radius-sm;
  cursor: pointer;
  color: $muted;
  transition: all 0.2s ease;
  line-height: 1;

  &:hover {
    color: $ink;
    background: $surface-soft;
  }

  i {
    font-size: 1.1rem;
    display: block;
  }
}

.notification-badge {
  position: absolute;
  top: 3px;
  right: 3px;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  font-size: 0.5rem;
  font-weight: 800;
  color: $on-primary;
  background: linear-gradient(135deg, #ff4757, #e6384a);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
}

// ─── Mobile ───
@include respond-below(lg) {
  .navbar-coinbase .navbar-collapse {
    background: $canvas;
    padding: 0.75rem;
    border-bottom: 1px solid $hairline;
  }

  .navbar-end {
    margin-top: 0.75rem;
    padding-top: 0.75rem;
    padding-left: 0;
    margin-left: 0;
    border-left: none;
    border-top: 1px solid $hairline;
    width: 100%;
  }
}
```

- [ ] **Step 2: Update navbar HTML template**

Edit `frontend/src/app/layout/navbar.html`:
- Change `navbar-premium` → `navbar-coinbase`
- Change `navbar-brand-premium` → `navbar-brand-coinbase`
- Change accent span class from inline to `brand-accent`
- Update class reference for `.btn-signin-nav`, `.btn-signup-nav` (keep same names)
- Change `Sign in` text to plain, and `Get started` as navy pill

- [ ] **Step 3: Update marketbar typography**

Edit `frontend/src/styles/_marketbar.scss`:
- Keep dark bg (`$primary-dark`)
- Update font-family on `.market-label`, `.market-value`, `.market-change` to use `$font-mono` for values
- All other styling stays the same

- [ ] **Step 4: Update footer**

Edit `frontend/src/app/app.html`: Change footer class from `footer-premium` to use new layout. Footer should have no background:

```html
<footer class="footer-coinbase">
  <div class="container-coinbase">
    <div class="d-flex flex-column flex-md-row justify-content-between align-items-center py-4">
      <span class="text-muted caption mb-2 mb-md-0">© 2024 ArinEdge. All Rights Reserved.</span>
      <div class="d-flex gap-2">
        <a href="#" class="footer-social" aria-label="Twitter"><i class="fa fa-twitter"></i></a>
        <a href="#" class="footer-social" aria-label="LinkedIn"><i class="fa fa-linkedin"></i></a>
        <a href="#" class="footer-social" aria-label="GitHub"><i class="fa fa-github"></i></a>
        <a href="#" class="footer-social" aria-label="Discord"><i class="fa fa-comments"></i></a>
      </div>
    </div>
  </div>
</footer>
```

Edit `frontend/src/styles/_layout.scss`:
- Update `.footer-premium` → `.footer-coinbase` with transparent bg, top hairline border
- Update `.footer-social` to use `$radius-full`
- Update `.footer-copy` → remove primary bg references

- [ ] **Step 5: Update navbar.component.scss overrides**

Edit `frontend/src/app/layout/navbar.scss`:
```scss
@use '../../styles/variables' as *;

.navbar-toggler {
  min-width: 44px;
  min-height: 44px;
}

.user-btn {
  min-height: 44px;
}
```

- [ ] **Step 6: Update app.scss**

Edit `frontend/src/app/app.scss` to remove unused imports if any.

- [ ] **Step 7: Verify build**

Run: `cd frontend && npx ng build`
Expected: Build succeeds

- [ ] **Step 8: Commit**

```bash
git add frontend/src/styles/_navbar.scss frontend/src/styles/_marketbar.scss frontend/src/styles/_layout.scss frontend/src/app/layout/ frontend/src/app/app.html frontend/src/app/app.scss
git commit -m "feat: update layout chrome — warm white navbar, updated footer"
```

---

### Task 6: Update Auth Pages (Login, Signup)

**Files:**
- Modify: `frontend/src/app/auth/login.html`
- Modify: `frontend/src/app/auth/login.scss`
- Modify: `frontend/src/app/auth/signup.html`
- Modify: `frontend/src/app/auth/signup.scss`
- Modify: `frontend/src/app/auth/signup.ts`

- [ ] **Step 0: Add signup component properties for password UX**

Edit `frontend/src/app/auth/signup.ts`. Add:
```typescript
export class Signup {
  // ... existing properties ...
  showPassword = false;

  get passwordStrength(): number {
    let score = 0;
    if (this.password.length >= 8) score++;
    if (/[A-Z]/.test(this.password)) score++;
    if (/[0-9]/.test(this.password)) score++;
    if (/[^A-Za-z0-9]/.test(this.password)) score++;
    return score;
  }
}
```

Remove `username`, `confirmPassword`, and `mobile` properties/fields — they're no longer collected at signup.

- [ ] **Step 1: Rewrite login.html with editorial card layout**

Edit `frontend/src/app/auth/login.html`:
```html
<div class="min-vh-100 d-flex align-items-center justify-content-center bg-surface-soft px-3">
  <div class="card-coinbase" style="max-width: 420px; width: 100%;">
    <div class="text-center mb-4">
      <div class="d-flex align-items-center justify-content-center mb-3">
        <span style="width: 52px; height: 52px; border-radius: var(--bs-border-radius-xl, 12px); background: rgba(8,33,64,0.08); color: #082140; display: flex; align-items: center; justify-content: center; font-size: 1.4rem;">
          <i class="fa fa-lock"></i>
        </span>
      </div>
      <h5 class="title-md mb-1">Welcome back</h5>
      <p class="body-sm text-muted mb-0">Sign in to your ArinEdge account</p>
    </div>

    @if (error) {
      <div class="alert alert-danger py-2 px-3 mb-3" style="font-size: 0.875rem;" role="alert">
        <i class="fa fa-exclamation-circle me-1"></i>{{ error }}
      </div>
    }

    <form (ngSubmit)="onSubmit()">
      <div class="mb-3">
        <label class="form-label">Email address</label>
        <input type="email" [(ngModel)]="email" name="email" required class="form-input" placeholder="you@example.com" autocomplete="email" />
      </div>

      <div class="mb-1">
        <label class="form-label">Password</label>
        <input type="password" [(ngModel)]="password" name="password" required class="form-input" placeholder="Enter your password" autocomplete="current-password" />
      </div>

      <div class="d-flex justify-content-between align-items-center mb-4">
        <div class="form-check">
          <input class="form-check-input" type="checkbox" id="remember" style="border-color: #D4CFC4;" />
          <label class="form-check-label" for="remember" style="font-size: 0.875rem; color: #4A4742;">Remember me</label>
        </div>
        <a routerLink="/forgot-password" class="btn-ghost" style="font-size: 0.875rem; padding: 0;">Forgot password?</a>
      </div>

      <button type="submit" class="btn btn-primary w-100" [disabled]="authService.loading()">
        @if (authService.loading()) {
          <span class="spinner-border spinner-border-sm me-1" role="status"></span>
        }
        Sign in
      </button>
    </form>

    <p class="text-center mt-4 mb-0" style="font-size: 0.875rem; color: #4A4742;">
      Don't have an account? <a routerLink="/signup" class="btn-ghost" style="font-size: 0.875rem; padding: 0; display: inline;">Create one</a>
    </p>
  </div>
</div>
```

- [ ] **Step 2: Rewrite login.scss**

Edit `frontend/src/app/auth/login.scss`:
```scss
@use '../../styles/variables' as *;
// Minimal overrides — most styling via global component classes
```

- [ ] **Step 3: Rewrite signup.html with split layout**

Edit `frontend/src/app/auth/signup.html`. Split into left info panel + right form card. Use `.card-coinbase` for the form section. Stack on mobile.

```html
<div class="min-vh-100 bg-surface-soft">
  <div class="container-coinbase py-5">
    <div class="row g-0 align-items-stretch">
      <!-- Left: brand info -->
      <div class="col-md-5 d-none d-md-flex flex-column justify-content-center pe-5">
        <div class="mb-4">
          <h4 style="font-weight: 800; color: #082140; letter-spacing: -0.03em;">
            <i class="fa fa-line-chart me-2"></i>Arin<span style="color: #F98822;">Edge</span>
          </h4>
        </div>
        <p class="title-md mb-4" style="line-height: 1.4;">Institutional-grade quantitative trading for advanced retail traders</p>
        <div class="d-flex flex-column gap-4">
          <div>
            <p class="caption-strong text-primary mb-1">THE MISSION</p>
            <p class="body-sm text-body">An institutional-grade quantitative trading and risk management platform designed for advanced retail traders in the Indian market.</p>
          </div>
          <div>
            <p class="caption-strong" style="color: #F98822; mb-1">MATHEMATICAL EDGE, NO SIGNALS</p>
            <p class="body-sm text-body">We refuse to feed traders buy/sell tips. Instead, we treat the market as a landscape of measurable risk.</p>
          </div>
          <div>
            <p class="caption-strong text-primary mb-1">THE ENGINE: KIYANNET</p>
            <p class="body-sm text-body">A highly optimized two-step LLM pipeline converting unstructured financial news into a live Knowledge Graph.</p>
          </div>
        </div>
      </div>
      <!-- Right: form card -->
      <div class="col-md-7 d-flex align-items-center">
        <div class="card-coinbase" style="max-width: 480px; width: 100%;">
          <div class="text-center mb-4">
            <div class="d-flex align-items-center justify-content-center mb-3">
              <span style="width: 52px; height: 52px; border-radius: 12px; background: rgba(249,136,34,0.1); color: #F98822; display: flex; align-items: center; justify-content: center; font-size: 1.4rem;">
                <i class="fa fa-user-plus"></i>
              </span>
            </div>
            <h5 class="title-md mb-1">Get started</h5>
            <p class="body-sm text-muted mb-0">Create your free account</p>
          </div>

          @if (error) {
            <div class="alert alert-danger py-2 px-3 mb-3" style="font-size: 0.875rem;">
              <i class="fa fa-exclamation-circle me-1"></i>{{ error }}
            </div>
          }

          <form (ngSubmit)="onSubmit()">
            <div class="mb-3">
              <label class="form-label">Full name</label>
              <input type="text" [(ngModel)]="fullName" name="fullName" required class="form-input" placeholder="John Doe" />
            </div>
            <div class="mb-3">
              <label class="form-label">Email address</label>
              <input type="email" [(ngModel)]="email" name="email" required class="form-input" placeholder="you@example.com" autocomplete="email" />
            </div>
            <div class="mb-3">
              <label class="form-label">Password</label>
              <div class="position-relative">
                <input [type]="showPassword ? 'text' : 'password'" [(ngModel)]="password" name="password" required class="form-input pe-5" placeholder="At least 8 characters" autocomplete="new-password" />
                <button type="button" class="btn-ghost position-absolute end-0 top-0 h-100 px-3" (click)="showPassword = !showPassword" style="border-radius: 0; font-size: 0.8rem;">
                  <i class="fa" [class.fa-eye]="!showPassword" [class.fa-eye-slash]="showPassword"></i>
                </button>
              </div>
              <!-- Password strength bar -->
              <div class="mt-2 d-flex align-items-center gap-2">
                <div class="d-flex gap-1 flex-grow-1">
                  <div class="flex-grow-1" style="height: 3px; border-radius: 2px; background: #D4CFC4;" [style.background]="passwordStrength >= 1 ? '#43c773' : '#D4CFC4'"></div>
                  <div class="flex-grow-1" style="height: 3px; border-radius: 2px; background: #D4CFC4;" [style.background]="passwordStrength >= 2 ? '#43c773' : '#D4CFC4'"></div>
                  <div class="flex-grow-1" style="height: 3px; border-radius: 2px; background: #D4CFC4;" [style.background]="passwordStrength >= 3 ? '#43c773' : '#D4CFC4'"></div>
                </div>
                <span class="caption" style="color: #4A4742; min-width: 50px; text-align: right;">
                  @if (passwordStrength === 0) { Weak }
                  @else if (passwordStrength === 1) { Fair }
                  @else if (passwordStrength === 2) { Good }
                  @else { Strong }
                </span>
              </div>
            </div>

            <!-- Trust signals -->
            <div class="mb-4 text-center">
              <p class="caption-strong mb-1" style="color: #082140;">Trusted by 5,000+ active retail traders</p>
              <p class="caption text-muted mb-0"><i class="fa fa-lock me-1"></i>Free forever. No credit card needed.</p>
            </div>

            <button type="submit" class="btn btn-primary w-100" [disabled]="authService.loading()">
              @if (authService.loading()) {
                <span class="spinner-border spinner-border-sm me-1"></span>
              }
              Start analyzing markets for free
            </button>
          </form>

          <p class="text-center mt-4 mb-0 body-sm text-body">
            Already have an account? <a routerLink="/login" class="btn-ghost" style="font-size: 0.875rem; padding: 0; display: inline;">Sign in</a>
          </p>
        </div>
      </div>
    </div>
  </div>
</div>
```

Complete the form fields matching the existing signup form structure but using `.form-input` and `.form-label` classes.

- [ ] **Step 4: Verify build**

Run: `cd frontend && npx ng build`
Expected: Build succeeds

- [ ] **Step 5: Commit**

```bash
git add frontend/src/app/auth/
git commit -m "feat: update auth pages with editorial card layout"
```

---

### Task 7: Update Dashboard Page

**Files:**
- Modify: `frontend/src/app/pages/dashboard/dashboard.html`
- Modify: `frontend/src/app/pages/dashboard/dashboard.scss`

- [ ] **Step 1: Rewrite dashboard.html with new component classes**

Edit `frontend/src/app/pages/dashboard/dashboard.html`:
- Replace `class="btn btn-primary btn-sm"` with `class="btn btn-primary btn-sm"`
- Replace `class="card-premium"` with `class="card-coinbase elevated"`
- Replace `class="stat-card"` with `class="stat-card"` (keep same, already matches)
- Replace `class="card-header"` → remove (Coinbase cards don't use header/footer separation — integrate heading into body)
- Replace `class="feature-icon blue"` with inline styled icon circle using new tokens
- Update heading tags from `<h4>` to `<h5 class="title-lg">`, `<h6>` to `<span class="title-md">`
- Update text color classes

- [ ] **Step 2: Update dashboard.scss**

Edit `frontend/src/app/pages/dashboard/dashboard.scss`:
```scss
@use '../../../styles/variables' as *;

.chart-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: $space-2;
  background: $surface-soft;
  border: 1px dashed $hairline;
  border-radius: $radius-md;
  color: $muted;
  min-height: 200px;
  aspect-ratio: 16 / 9;
  width: 100%;

  i { opacity: 0.4; }
  span { font-size: 0.8rem; }
}

.chart-placeholder-md {
  height: 220px;
}
```

- [ ] **Step 3: Verify build**

Run: `cd frontend && npx ng build`
Expected: Build succeeds

- [ ] **Step 4: Commit**

```bash
git add frontend/src/app/pages/dashboard/
git commit -m "feat: update dashboard page with new component classes"
```

---

### Task 8: Migrate All Page Modules

**Files:**
- Modify: All 11 page modules — `.html` templates + `.scss` files

Pages to update:
- `frontend/src/app/pages/backtest/` (+ 3 sub-pages)
- `frontend/src/app/pages/expiry/` (+ 3 sub-pages)
- `frontend/src/app/pages/kiyannet/` (+ 2 sub-pages)
- `frontend/src/app/pages/balancer/` (+ 3 sub-pages)
- `frontend/src/app/pages/screener/` (+ 3 sub-pages)
- `frontend/src/app/pages/nexus/`
- `frontend/src/app/pages/options/`
- `frontend/src/app/pages/analytics/`
- `frontend/src/app/pages/papertrade/`
- `frontend/src/app/pages/profile/`

- [ ] **Step 1: Apply class migrations to each page**

For each page template, apply these class replacements:
- `card-premium` → `card-coinbase elevated`
- `btn-primary` → `btn-primary` (keeps same, already updated)
- `btn-secondary` → `btn-secondary`
- `btn-sm` → `btn-sm`
- `stat-card` → `stat-card` (same)
- Remove `.card-header`, `.card-body` wrappers — consolidate into the card itself

- [ ] **Step 2: Update page headers**

Each page should use this pattern:
```html
<div class="page-header d-flex justify-content-between align-items-center mb-4">
  <div>
    <h5 class="title-lg mb-1">Page Title</h5>
    <p class="body-sm text-muted mb-0">Page description</p>
  </div>
  <button class="btn btn-primary btn-sm"><i class="fa fa-refresh me-1"></i>Refresh</button>
</div>
```

- [ ] **Step 3: Verify build after each batch**

Run: `cd frontend && npx ng build`
Expected: Build succeeds

- [ ] **Step 4: Commit batches**

Commit after each 2-3 pages:

```bash
git add frontend/src/app/pages/backtest/ frontend/src/app/pages/expiry/
git commit -m "feat: update backtest and expiry pages with new design classes"

git add frontend/src/app/pages/kiyannet/ frontend/src/app/pages/balancer/
git commit -m "feat: update kiyannet and balancer pages"

git add frontend/src/app/pages/screener/ frontend/src/app/pages/nexus/ frontend/src/app/pages/options/
git commit -m "feat: update screener, nexus, and options pages"

git add frontend/src/app/pages/analytics/ frontend/src/app/pages/papertrade/ frontend/src/app/pages/profile/
git commit -m "feat: update remaining page modules"
```

---

### Task 9: Visual QA and Polish

**Files:** All modified files

- [ ] **Step 1: Smoke test all pages**

Run: `cd frontend && npx ng build`
Expected: No build errors

- [ ] **Step 2: Verify the redeployed frontend**

Run deploy script: `cd frontend/.. && ./deploy/deploy-frontend.sh`
Expected: Build + copy + docker build + container restart — frontend accessible at server IP:3000

- [ ] **Step 3: Commit any fixes**

```bash
git add -A
git commit -m "fix: visual QA fixes post-redesign"
```
