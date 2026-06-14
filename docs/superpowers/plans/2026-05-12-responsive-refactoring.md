# Responsive Refactoring Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refactor the ArinEdge Angular 21 SPA from fixed-dimension, non-responsive CSS to a production-quality SCSS + Bootstrap 5 responsive design system across all 30+ components.

**Architecture:** SCSS design system (variables, breakpoints, typography, utilities, layout, components partials) layered on top of Bootstrap 5 grid/utilities. All `.css` files renamed to `.scss` with nested, mixin-driven styles. Component templates updated to use responsive Bootstrap patterns and remove inline styles.

**Tech Stack:** Angular 21, Bootstrap 5.3, Font Awesome 4.7, SCSS (via `sass` package), Angular CLI custom styles builder

---

### Task 1: Install SCSS dependencies and create design system directory

**Files:**
- Modify: `package.json` (add sass devDependency)
- Modify: `angular.json` (update styles entry to .scss)
- Create: `src/styles/` directory

- [ ] **Install sass package**

Run: `npm install -D sass`

Expected: sass added to devDependencies in package.json

- [ ] **Update angular.json to reference styles.scss**

Edit `angular.json` line 30:
```
"src/styles.css" → "src/styles.scss"
```

- [ ] **Create styles directory**

Run: `mkdir -p src/styles`

- [ ] **Commit**

```bash
git add package.json package-lock.json angular.json
git commit -m "chore: add sass dep and configure angular.json for scss"
```

---

### Task 2: Create SCSS design system partials

**Files:**
- Create: `src/styles/_variables.scss`
- Create: `src/styles/_breakpoints.scss`
- Create: `src/styles/_typography.scss`
- Create: `src/styles/_utilities.scss`
- Create: `src/styles/_layout.scss`
- Create: `src/styles/_components.scss`
- Create: `src/styles/_navbar.scss`
- Create: `src/styles/_marketbar.scss`

- [ ] **Create `_variables.scss`** — all design tokens extracted from existing `styles.css` :root + new spacing/breakpoint variables

```scss
// ─── Colors ───
$primary:        #082140;
$primary-dark:   #051830;
$primary-light:  #0d3060;
$secondary:      #F98822;
$secondary-hover:#e67a1e;
$danger:         #fe0000;
$danger-hover:   #d40000;
$success:        #43c773;
$success-hover:  #2fa85a;
$white:          #F7F4EF;
$gray-50:        #FAF9F6;
$gray-100:       #F0EDE5;
$gray-200:       #E5E0D5;
$gray-300:       #D4CFC4;
$gray-400:       #A09B90;
$gray-500:       #6B6760;
$gray-600:       #4A4742;
$gray-700:       #3A3733;
$gray-800:       #2A2723;
$gray-900:       #1A1815;

// ─── Shadows ───
$shadow-sm: 0 1px 2px rgba(0,0,0,0.04);
$shadow-md: 0 4px 12px rgba(0,0,0,0.06);
$shadow-lg: 0 8px 28px rgba(0,0,0,0.08);
$shadow-xl: 0 16px 40px rgba(0,0,0,0.10);

// ─── Radii ───
$radius-sm: 6px;
$radius-md: 10px;
$radius-lg: 14px;
$radius-xl: 20px;

// ─── Transitions ───
$transition: 0.2s cubic-bezier(0.4, 0, 0.2, 1);

// ─── Spacing scale ───
$space-1: 0.25rem;
$space-2: 0.5rem;
$space-3: 0.75rem;
$space-4: 1rem;
$space-5: 1.25rem;
$space-6: 1.5rem;
$space-8: 2rem;
$space-10: 2.5rem;
$space-12: 3rem;

// ─── Layout ───
$navbar-height: 52px;
$marketbar-height: 34px;
$footer-height: 48px;

// ─── Fonts ───
$font-heading: 'Space Grotesk', sans-serif;
$font-body: 'Roboto', ui-sans-serif, system-ui, sans-serif;
```

- [ ] **Create `_breakpoints.scss`** — mobile-first mixins aligned with Bootstrap 5

```scss
$breakpoints: (
  'xs': 0,
  'sm': 576px,
  'md': 768px,
  'lg': 992px,
  'xl': 1200px,
  'xxl': 1400px,
);

@mixin respond-above($bp) {
  $min: map-get($breakpoints, $bp);
  @if $min and $min > 0 {
    @media (min-width: $min) { @content; }
  } @else {
    @content;
  }
}

@mixin respond-below($bp) {
  $max: map-get($breakpoints, $bp);
  @if $max {
    @media (max-width: ($max - 0.02px)) { @content; }
  }
}
```

- [ ] **Create `_typography.scss`** — fluid type scale

```scss
// Fluid typography using clamp()
// Base: 16px reference at 320vw, 18px at 1920vw
$type-scale: (
  'h1': clamp(1.5rem, 1.2rem + 1.5vw, 2.5rem),
  'h2': clamp(1.25rem, 1rem + 1.2vw, 2rem),
  'h3': clamp(1.1rem, 0.9rem + 1vw, 1.5rem),
  'h4': clamp(1rem, 0.85rem + 0.8vw, 1.25rem),
  'h5': clamp(0.9rem, 0.8rem + 0.5vw, 1.1rem),
  'h6': clamp(0.8rem, 0.75rem + 0.3vw, 0.95rem),
  'body': clamp(0.875rem, 0.8rem + 0.3vw, 1rem),
  'small': clamp(0.7rem, 0.65rem + 0.2vw, 0.8rem),
  'xs': clamp(0.6rem, 0.55rem + 0.2vw, 0.7rem),
);

@each $tag, $size in $type-scale {
  .text-#{$tag} {
    font-size: $size;
  }
}

h1, .h1 { font-size: map-get($type-scale, 'h1'); }
h2, .h2 { font-size: map-get($type-scale, 'h2'); }
h3, .h3 { font-size: map-get($type-scale, 'h3'); }
h4, .h4 { font-size: map-get($type-scale, 'h4'); }
h5, .h5 { font-size: map-get($type-scale, 'h5'); }
h6, .h6 { font-size: map-get($type-scale, 'h6'); }

h1, h2, h3, h4, h5, h6 {
  font-weight: 700;
  letter-spacing: -0.02em;
  color: $gray-900;
  margin-bottom: 0;
}
```

- [ ] **Create `_utilities.scss`** — responsive helper classes

```scss
// ─── Responsive containers ───
.responsive-container {
  width: 100%;
  padding-right: clamp(0.75rem, 2vw, 1.5rem);
  padding-left: clamp(0.75rem, 2vw, 1.5rem);
  margin-right: auto;
  margin-left: auto;
}

// ─── Flex helpers ───
.flex-center {
  display: flex;
  align-items: center;
  justify-content: center;
}

.flex-between {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.flex-gap-1 { gap: $space-1; }
.flex-gap-2 { gap: $space-2; }
.flex-gap-3 { gap: $space-3; }
.flex-gap-4 { gap: $space-4; }

// ─── Responsive visibility ───
@each $bp in (sm, md, lg, xl) {
  .hide-#{$bp}-up {
    @include respond-above($bp) { display: none !important; }
  }
  .hide-#{$bp}-down {
    @include respond-below($bp) { display: none !important; }
  }
}

// ─── Touch targets ───
.touch-target {
  min-height: 44px;
  min-width: 44px;
}

// ─── Responsive spacing ───
.responsive-p {
  padding: clamp($space-2, 2vw, $space-4);
}
.responsive-px {
  padding-left: clamp($space-2, 2vw, $space-4);
  padding-right: clamp($space-2, 2vw, $space-4);
}
.responsive-py {
  padding-top: clamp($space-2, 1.5vw, $space-3);
  padding-bottom: clamp($space-2, 1.5vw, $space-3);
}

// ─── Truncate text ───
.truncate {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

// ─── Empty state ───
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: $space-2;
  color: $gray-400;
  text-align: center;
  padding: $space-6;
  i { font-size: 1.5rem; }
  p {
    font-size: 0.85rem;
    margin: 0;
    color: $gray-400;
  }
}
```

- [ ] **Create `_layout.scss`** — app shell, auth-bg, footer, page headers

```scss
// ─── App root ───
app-root {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  min-height: 100dvh;
}

main {
  flex: 1;
}

// ─── Page header ───
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: $space-5;

  @include respond-below(sm) {
    flex-direction: column;
    align-items: flex-start;
    gap: $space-2;
  }

  h4 {
    font-size: map-get($type-scale, 'h4');
    margin-bottom: $space-1;
  }

  p {
    font-size: map-get($type-scale, 'small');
    color: $gray-400;
    margin: 0;
  }
}

// ─── Auth background ───
.auth-bg {
  position: relative;
  background-color: rgba(8, 33, 64, 0.04);
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: $space-4;

  &::before {
    content: '';
    position: absolute;
    inset: 0;
    background: url('/webbg.jpg') center / cover no-repeat;
    opacity: 0.12;
    pointer-events: none;
    z-index: 0;
  }

  > * {
    position: relative;
    z-index: 1;
  }
}

// ─── Footer ───
.footer-premium {
  background: $primary;
  padding: $space-2 0;

  .footer-copy {
    color: rgba(255,255,255,0.55);
    font-size: map-get($type-scale, 'xs');
  }

  .footer-social {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    color: rgba(255,255,255,0.5);
    transition: all $transition;

    &:hover {
      color: #fff;
      background: rgba(255,255,255,0.1);
    }
  }
}
```

- [ ] **Create `_components.scss`** — shared .card-premium, .stat-card, .table-premium, .btn, .auth-card, .badge, .dropdown, forms

Extract and refactor from existing `styles.css` lines 150-536. Use SCSS nesting, variables, and add responsive overrides. Full file content follows existing patterns but with SCSS nesting + responsive additions.

Key additions:
- `.card-premium .card-body` — replace fixed padding with responsive
- `.stat-card .stat-value` — use `clamp()` for font-size
- `.table-premium` — ensure `overflow-x: auto` is the default
- `.auth-card` — max-width: 400px, responsive padding

- [ ] **Create `_navbar.scss`** — full navbar styles extracted from `src/app/layout/navbar.css` + `src/styles.css` navbar section, converted to SCSS with nesting

- [ ] **Create `_marketbar.scss`** — full marketbar styles extracted from `src/app/layout/marketbar.css`, converted to SCSS + responsive fixes (remove fixed height, add collapse for mobile)

- [ ] **Commit**

```bash
git add src/styles/
git commit -m "feat: add scss design system partials"
```

---

### Task 3: Create global styles.scss entry point

**Files:**
- Create: `src/styles.scss`

- [ ] **Create `src/styles.scss`** — imports all partials, global resets, and CSS variable declarations

```scss
@use 'styles/variables' as *;
@use 'styles/breakpoints' as *;
@use 'styles/typography' as *;
@use 'styles/utilities' as *;
@use 'styles/layout' as *;
@use 'styles/components' as *;
@use 'styles/navbar' as *;
@use 'styles/marketbar' as *;

// ─── CSS Variables (keep for runtime access) ───
:root {
  --font-space-grotesk: 'Space Grotesk';
  --font-roboto: 'Roboto';
  --primary: #{$primary};
  --primary-dark: #{$primary-dark};
  --primary-light: #{$primary-light};
  --secondary: #{$secondary};
  --secondary-hover: #{$secondary-hover};
  --danger: #{$danger};
  --danger-hover: #{$danger-hover};
  --success: #{$success};
  --success-hover: #{$success-hover};
  --white: #{$white};
  --gray-50: #{$gray-50};
  --gray-100: #{$gray-100};
  --gray-200: #{$gray-200};
  --gray-300: #{$gray-300};
  --gray-400: #{$gray-400};
  --gray-500: #{$gray-500};
  --gray-600: #{$gray-600};
  --gray-700: #{$gray-700};
  --gray-800: #{$gray-800};
  --gray-900: #{$gray-900};
  --shadow-sm: #{$shadow-sm};
  --shadow-md: #{$shadow-md};
  --shadow-lg: #{$shadow-lg};
  --shadow-xl: #{$shadow-xl};
  --radius-sm: #{$radius-sm};
  --radius-md: #{$radius-md};
  --radius-lg: #{$radius-lg};
  --radius-xl: #{$radius-xl};
  --transition: #{$transition};
}

// ─── Base ───
html, body {
  height: 100%;
  margin: 0;
}

html { scroll-behavior: smooth; }

body {
  font-family: $font-body;
  background-color: $gray-50;
  color: $gray-800;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  letter-spacing: -0.01em;
  line-height: 1.6;
}

a { text-decoration: none; }
```

- [ ] **Delete `src/styles.css`** (replaced by `src/styles.scss`)

- [ ] **Commit**

```bash
git add src/styles.scss
git rm src/styles.css
git commit -m "feat: replace styles.css with modular styles.scss entry point"
```

---

### Task 4: Convert all component CSS files to SCSS and update .ts imports

**Files:**
- Modify (rename .css → .scss): ALL component CSS files (~32 files)
- Modify: `src/app/app.ts`
- Modify: `src/app/layout/navbar.ts`
- Modify: `src/app/layout/marketbar.ts`
- Modify: ALL page component .ts files

- [ ] **Rename and create component SCSS files**

For each component, rename the .css file to .scss. For empty CSS files, create a minimal SCSS file with:
```scss
@use '../../../styles/variables' as *;
@use '../../../styles/breakpoints' as *;
```

Adjust the `@use` path based on component depth:
- Root (`app.ts`): `@use 'styles/variables' as *;`
- Layout/ (`navbar.ts`): `@use '../../styles/variables' as *;`
- Pages/ (`dashboard/dashboard.ts`): `@use '../../../styles/variables' as *;`
- Auth/ (`login.ts`): `@use '../../styles/variables' as *;`

- [ ] **Update all component .ts styleUrl references**

Change `styleUrl: './foo.css'` to `styleUrl: './foo.scss'` in every component .ts file:

- `src/app/app.ts` → `styleUrl: './app.scss'`
- `src/app/layout/navbar.ts` → `styleUrl: './navbar.scss'`
- `src/app/layout/marketbar.ts` → `styleUrl: './marketbar.scss'`
- `src/app/auth/login.ts` → `styleUrl: './login.scss'`
- `src/app/auth/signup.ts` → `styleUrl: './signup.scss'`
- `src/app/auth/forgot-password.ts` → `styleUrl: './forgot-password.scss'`
- `src/app/auth/reset-password.ts` → `styleUrl: './reset-password.scss'`
- `src/app/pages/dashboard/dashboard.ts` → `styleUrl: './dashboard.scss'`
- `src/app/pages/screener/screener.ts` → `styleUrl: './screener.scss'`
- `src/app/pages/screener/vcp/screener-vcp.ts` → `styleUrl: './screener-vcp.scss'`
- `src/app/pages/screener/hawkes/screener-hawkes.ts` → `styleUrl: './screener-hawkes.scss'`
- `src/app/pages/screener/volume/screener-volume.ts` → `styleUrl: './screener-volume.scss'`
- `src/app/pages/screener/custom/screener-custom.ts` → `styleUrl: './screener-custom.scss'`
- `src/app/pages/balancer/balancer.ts` → `styleUrl: './balancer.scss'`
- `src/app/pages/balancer/hedge/balancer-hedge.ts` → `styleUrl: './balancer-hedge.scss'`
- `src/app/pages/balancer/correlation/balancer-correlation.ts` → `styleUrl: './balancer-correlation.scss'`
- `src/app/pages/balancer/pca/balancer-pca.ts` → `styleUrl: './balancer-pca.scss'`
- `src/app/pages/balancer/var/balancer-var.ts` → `styleUrl: './balancer-var.scss'`
- `src/app/pages/backtest/backtest.ts` → `styleUrl: './backtest.scss'`
- `src/app/pages/backtest/strategy/backtest-strategy.ts` → `styleUrl: './backtest-strategy.scss'`
- `src/app/pages/backtest/options/backtest-options.ts` → `styleUrl: './backtest-options.scss'`
- `src/app/pages/backtest/stocks/backtest-stocks.ts` → `styleUrl: './backtest-stocks.scss'`
- `src/app/pages/backtest/multi-asset/backtest-multi-asset.ts` → `styleUrl: './backtest-multi-asset.scss'`
- `src/app/pages/kiyannet/kiyannet.ts` → `styleUrl: './kiyannet.scss'`
- `src/app/pages/kiyannet/anomaly/kiyannet-anomaly.ts` → `styleUrl: './kiyannet-anomaly.scss'`
- `src/app/pages/kiyannet/news/kiyannet-news.ts` → `styleUrl: './kiyannet-news.scss'`
- `src/app/pages/expiry/calendar/expiry-calendar.ts` → `styleUrl: './expiry-calendar.scss'`
- `src/app/pages/expiry/gamma/expiry-gamma.ts` → `styleUrl: './expiry-gamma.scss'`
- `src/app/pages/expiry/surface/expiry-surface.ts` → `styleUrl: './expiry-surface.scss'`
- `src/app/pages/expiry/chain/expiry-chain.ts` → `styleUrl: './expiry-chain.scss'`
- `src/app/pages/papertrade/papertrade.ts` → `styleUrl: './papertrade.scss'`
- `src/app/pages/nexus/nexus.ts` → `styleUrl: './nexus.scss'`
- `src/app/pages/options/options.ts` → `styleUrl: './options.scss'`
- `src/app/pages/analytics/analytics.ts` → `styleUrl: './analytics.scss'`
- `src/app/pages/profile/profile.ts` → `styleUrl: './profile.scss'`

- [ ] **Build to verify no errors**

Run: `npm run build`

Expected: Build succeeds with no style-related errors

- [ ] **Commit**

```bash
git add src/app/
git commit -m "chore: convert all component css files to scss and update imports"
```

---

### Task 5: Refactor app shell and layout for responsiveness

**Files:**
- Modify: `src/app/app.html`
- Modify: `src/app/app.scss`
- Modify: `src/app/layout/navbar.html`
- Modify: `src/app/layout/navbar.scss`
- Modify: `src/app/layout/marketbar.html`
- Modify: `src/app/layout/marketbar.scss`

- [ ] **Update `app.scss`** — convert to SCSS

```scss
@use 'styles/variables' as *;
@use 'styles/breakpoints' as *;

app-root {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  min-height: 100dvh;
}

main {
  flex: 1;
}
```

- [ ] **Refactor `navbar.html`** — convert manual dropdown positioning to Bootstrap's dropdown where possible, ensure mobile collapse works properly

Remove inline styles. The current template already uses Bootstrap navbar markup reasonably well. Changes:
- Ensure `.navbar-toggler-icon` has sufficient touch target
- Remove inline `style="color: ..."` attributes — use SCSS classes
- Ensure `.navbar-end` user section wraps properly on mobile

- [ ] **Refactor `navbar.scss`** — convert to SCSS nesting, add responsive improvements

```scss
@use '../../styles/variables' as *;
@use '../../styles/breakpoints' as *;

// ─── Navbar Toggler ───
.navbar-toggler-icon {
  background-image: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 30 30'%3e%3cpath stroke='rgba(255,255,255,0.7)' stroke-linecap='round' stroke-miterlimit='10' stroke-width='2' d='M4 7h22M4 15h22M4 23h22'/%3e%3c/svg%3e");
}

.navbar-toggler {
  padding: $space-2;
  min-width: 44px;
  min-height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
}

// ─── Nav Items ───
.nav-item {
  margin: 0 2px;
}

.nav-link {
  display: flex !important;
  align-items: center;
  gap: $space-1;
  color: rgba(255,255,255,0.6) !important;
  font-size: 0.82rem;
  font-weight: 500;
  padding: $space-2 $space-3;
  border-radius: $radius-sm;
  transition: all $transition;
  letter-spacing: -0.01em;
  white-space: nowrap;
  position: relative;

  i {
    font-size: 0.85rem;
    width: 16px;
    text-align: center;
    transition: color $transition;
  }

  &:hover {
    color: #fff !important;
    background: rgba(255,255,255,0.08);
  }

  &.active {
    color: #fff !important;
    background: rgba(255,255,255,0.12);
    i { color: $secondary; }
  }

  &::after {
    content: '';
    position: absolute;
    bottom: -2px;
    left: 50%;
    transform: translateX(-50%);
    width: 0;
    height: 2px;
    background: $secondary;
    border-radius: 1px;
    transition: width $transition;
  }

  &:hover::after,
  &.active::after {
    width: 18px;
  }
}

.nav-link-dropdown {
  cursor: default;
}

.nav-chevron {
  font-size: 0.5rem !important;
  width: auto !important;
  margin-left: $space-1;
  opacity: 0.5;
}

// ─── Hover Dropdown ───
.nav-dropdown {
  position: absolute;
  top: 100%;
  left: 50%;
  transform: translateX(-50%) translateY(4px);
  min-width: 220px;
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
  background: #fff;
  border: 1px solid $gray-200;
  border-radius: $radius-md;
  box-shadow: $shadow-lg;
  padding: $space-1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.nav-dropdown-item {
  display: flex;
  flex-direction: column;
  gap: 1px;
  padding: $space-2 $space-3;
  border-radius: $radius-sm;
  text-decoration: none;
  transition: all $transition;

  &:hover {
    background: $gray-50;
  }
}

.nav-dropdown-label {
  font-size: 0.82rem;
  font-weight: 600;
  color: $gray-800;
}

.nav-dropdown-desc {
  font-size: 0.68rem;
  font-weight: 400;
  color: $gray-400;
  line-height: 1.3;
}

// ─── Navbar End / User Section ───
.navbar-end {
  position: relative;
  padding-left: $space-3;
  margin-left: $space-2;

  &::before {
    content: '';
    position: absolute;
    left: 0;
    top: 50%;
    transform: translateY(-50%);
    width: 1px;
    height: 24px;
    background: rgba(255,255,255,0.08);
  }
}

.user-btn {
  gap: $space-2;
  padding: 0.15rem $space-2 0.15rem 0.15rem !important;
  border-radius: 100px;
  border: 1px solid rgba(255,255,255,0.12);
  transition: all $transition;

  &:hover {
    background: rgba(255,255,255,0.08) !important;
    border-color: rgba(255,255,255,0.25);
  }
}

.user-avatar {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: linear-gradient(135deg, $secondary, #e67a1e);
  color: #fff;
  font-weight: 700;
  font-size: 0.78rem;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: 0 0 0 2px rgba(249,136,34,0.2);
}

.user-name-label {
  font-size: 0.8rem;
  font-weight: 500;
  color: rgba(255,255,255,0.85);
  max-width: 100px;
  overflow: hidden;
  text-overflow: ellipsis;
  @include respond-below(lg) { display: none; }
}

.user-chevron {
  font-size: 0.55rem;
  color: rgba(255,255,255,0.35);
}

// ─── Notification ───
.notification-btn {
  position: relative;
  background: none;
  border: none;
  padding: $space-2;
  border-radius: $radius-sm;
  cursor: pointer;
  color: rgba(255,255,255,0.55);
  transition: all $transition;
  line-height: 1;
  min-width: 44px;
  min-height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;

  &:hover {
    color: #fff;
    background: rgba(255,255,255,0.08);
  }

  i { font-size: 1.05rem; }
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
  color: #fff;
  background: linear-gradient(135deg, #ff4757, #e6384a);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 1px 4px rgba(230, 56, 74, 0.4);
  line-height: 1;
}

.navbar-end .dropdown {
  position: relative;
  .dropdown-menu { right: 0; left: auto; transform-origin: top right; }
}

// ─── Mobile ───
@include respond-below(xl) {
  .navbar-premium .navbar-collapse {
    background: $primary;
    padding: $space-3;
    border-radius: 0 0 $radius-md $radius-md;
    border-top: 1px solid rgba(255,255,255,0.06);
    max-height: calc(100vh - 56px);
    overflow-y: auto;
  }

  .nav-link { padding: $space-2 $space-3; }

  .nav-dropdown {
    position: static;
    transform: none;
    opacity: 1;
    visibility: visible;
    padding: 0 0 0 $space-4;
    min-width: auto;
    &.show { transform: none; }
  }

  .nav-dropdown-inner {
    background: rgba(255,255,255,0.04);
    border: none;
    box-shadow: none;
    padding: $space-1;
  }

  .nav-dropdown-label { color: rgba(255,255,255,0.8); }
  .nav-dropdown-desc { color: rgba(255,255,255,0.4); }

  .navbar-end {
    margin-top: $space-3;
    padding-top: $space-3;
    padding-left: 0;
    margin-left: 0;
    border-top: 1px solid rgba(255,255,255,0.06);
    width: 100%;

    &::before { display: none; }
  }

  .btn-signin-nav,
  .btn-signup-nav {
    display: block;
    text-align: center;
  }

  .btn-signup-nav { margin-top: $space-2; }
}

// ─── Sign in/up nav buttons (unauthenticated) ───
.btn-signin-nav {
  color: rgba(255,255,255,0.85);
  font-size: 1rem;
  font-weight: 500;
  padding: $space-1 $space-3;
  border-radius: $radius-sm;
  transition: all $transition;
  text-decoration: none;
  letter-spacing: -0.01em;

  &:hover { color: #fff; background: rgba(255,255,255,0.06); }
}

.btn-signup-nav {
  background: $secondary;
  color: #fff !important;
  font-size: 1rem;
  font-weight: 600;
  padding: 0.32rem 0.85rem;
  border-radius: $radius-sm;
  border: none;
  transition: all $transition;
  letter-spacing: -0.01em;
  box-shadow: 0 2px 8px rgba(249,136,34,0.25);

  &:hover {
    background: $secondary-hover;
    box-shadow: 0 4px 14px rgba(249,136,34,0.35);
    transform: translateY(-1px);
  }
}
```

- [ ] **Refactor `marketbar.html`** — simplify for mobile: collapse secondary items (ADV/DEC, FII/DII, SENTIMENT, STRESS) on small screens

Key changes to template:
- Wrap secondary items (ADV/DEC through STRESS) in a container with `class="marketbar-secondary hide-sm-down"`
- Ensure `.market-bar-inner` uses `flex-wrap: wrap` on small screens
- Remove all inline styles

- [ ] **Refactor `marketbar.scss`** — remove fixed height, add responsive collapse

```scss
@use '../../styles/variables' as *;
@use '../../styles/breakpoints' as *;

.market-bar {
  background: $primary-dark;
  border-bottom: 1px solid rgba(255,255,255,0.04);
  border-top: 1px solid rgba(255,255,255,0.05);
  box-shadow: 0 2px 8px rgba(0,0,0,0.2);
  display: flex;
  align-items: center;
  min-height: $marketbar-height;

  @include respond-below(sm) {
    min-height: 28px;
  }
}

.market-bar-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: $space-2;
  width: 100%;

  @include respond-below(sm) {
    flex-wrap: wrap;
    gap: 0;
  }
}

.market-items {
  display: flex;
  align-items: center;
  overflow-x: auto;
  scrollbar-width: thin;
  flex: 1;
  min-width: 0;

  &::-webkit-scrollbar { height: 2px; }
  &::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.15); border-radius: 2px; }
}

.marketbar-secondary {
  display: flex;
  align-items: center;

  @include respond-below(sm) { display: none; }
}

.market-item {
  display: flex;
  align-items: center;
  gap: $space-2;
  white-space: nowrap;
  padding: 0 $space-2;
  min-height: $marketbar-height;

  @include respond-below(sm) { padding: 0 $space-1; gap: $space-1; }
}

.market-item-gauge { gap: $space-2; }

.market-label {
  font-size: 0.62rem;
  font-weight: 600;
  color: #fff;
  text-transform: uppercase;
  letter-spacing: 0.04em;

  @include respond-below(sm) { font-size: 0.55rem; }
}

.market-value {
  font-size: clamp(0.62rem, 1vw, 0.72rem);
  font-weight: 600;
  font-variant-numeric: tabular-nums;

  &.up { color: $success; }
  &.down { color: $danger; }
  &.neutral { color: $gray-300; }
}

.market-change {
  font-size: clamp(0.55rem, 0.9vw, 0.65rem);
  font-weight: 500;
  font-variant-numeric: tabular-nums;

  &.up { color: $success; }
  &.down { color: $danger; }
  &.neutral { color: $gray-300; }
}

.market-divider {
  width: 1px;
  height: 16px;
  background: rgba(255,255,255,0.06);
  flex-shrink: 0;
}

.market-sep {
  color: $gray-500;
  font-size: 0.6rem;
  font-weight: 300;
}

.market-tools {
  display: flex;
  align-items: center;
  gap: $space-2;
  padding-left: $space-3;
  border-left: 1px solid rgba(255,255,255,0.06);
  flex-shrink: 0;

  @include respond-below(sm) { padding-left: $space-2; gap: $space-1; }
}

.market-status {
  display: flex;
  align-items: center;
  gap: $space-1;
  font-size: 0.65rem;
  font-weight: 800;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  padding: 3px 10px;
  border-radius: 4px;
  transition: all 0.3s ease;

  &.open {
    color: #0a0f0a;
    background: #22c55e;
  }

  &.closed {
    color: #f87171;
    background: rgba(248, 113, 113, 0.08);
    border: 1px solid rgba(248, 113, 113, 0.15);

    .status-dot { background: #f87171; box-shadow: 0 0 6px rgba(248, 113, 113, 0.4); }
  }
}

.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex-shrink: 0;

  .market-status.open & {
    background: #0a0f0a;
    box-shadow: 0 0 8px rgba(34, 197, 94, 0.8);
    animation: pulse-dot 1.2s ease-in-out infinite;
  }
}

@keyframes pulse-dot {
  0%, 100% { transform: scale(1); opacity: 1; }
  50% { transform: scale(1.3); opacity: 0.6; }
}

.market-divider-v {
  width: 1px;
  height: 14px;
  background: rgba(255,255,255,0.06);
  flex-shrink: 0;
}

.market-clock {
  display: flex;
  align-items: center;
  gap: $space-1;
  flex-shrink: 0;
  color: #fff;
  font-size: clamp(0.6rem, 1vw, 0.68rem);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.02em;

  i { color: $secondary; font-size: 0.75rem; }

  @include respond-below(sm) { display: none; }
}

// ─── Sentiment Gauge ───
.sentiment-gauge {
  display: flex;
  align-items: center;
  gap: $space-2;
}

.sentiment-bar {
  width: 42px;
  height: 4px;
  background: rgba(255,255,255,0.1);
  border-radius: 2px;
  overflow: hidden;
}

.sentiment-fill {
  height: 100%;
  border-radius: 2px;
  background: linear-gradient(90deg, $danger, $secondary, $success);
}

.sentiment-label {
  font-size: 0.62rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.03em;

  &.bullish { color: $success; }
  &.bearish { color: $danger; }
  &.neutral { color: $gray-300; }
}

// ─── Stress Indicator ───
.stress-indicator {
  display: flex;
  align-items: center;
  gap: $space-1;
}

.stress-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex-shrink: 0;
}

.stress-scale {
  display: flex;
  gap: 2px;
  align-items: center;
}

.stress-level {
  width: 8px;
  height: 8px;
  border-radius: 1px;
  background: rgba(255,255,255,0.08);

  &.active { background: $success; }
}

.stress-label {
  font-size: 0.6rem;
  font-weight: 600;
  color: $success;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}
```

- [ ] **Build to verify**

Run: `npm run build` — should succeed

- [ ] **Commit**

```bash
git add src/app/
git commit -m "refactor: convert navbar and marketbar to scss with responsive fixes"
```

---

### Task 6: Refactor auth pages — move inline styles, fix signup mobile layout

**Files:**
- Modify: `src/app/auth/login.html`
- Modify: `src/app/auth/login.scss`
- Modify: `src/app/auth/signup.html`
- Modify: `src/app/auth/signup.scss`
- Modify: `src/app/auth/forgot-password.html`
- Modify: `src/app/auth/forgot-password.scss`
- Modify: `src/app/auth/reset-password.html`
- Modify: `src/app/auth/reset-password.scss`

- [ ] **Refactor `login.html`** — remove all inline `style` attributes into CSS classes

Move `style="font-weight: 700; ..."`, `style="font-size: 0.85rem;"`, etc. into component SCSS classes. No functional changes.

- [ ] **Refactor `login.scss`** — minimal, just import tokens

```scss
@use '../../styles/variables' as *;

.login-title { font-weight: 700; letter-spacing: -0.02em; }
.login-subtitle { font-size: 0.85rem; font-weight: 400; color: $gray-400; }
.login-link { font-size: 0.8rem; }
.login-text { font-size: 0.85rem; color: $gray-500; }
```

- [ ] **Refactor `signup.html`** — **CRITICAL FIX**: left info panel disappears on mobile

Changes:
1. Remove `min-height: 560px` from the row
2. Remove inline border-radius styles
3. On < 768px: the left panel (ArinEdge info) currently disappears because it's `col-md-6`. Instead, show a condensed hero strip at top.
4. Wrap the info column content to show as a compact top banner on mobile
5. Remove all inline styles

Refactored template structure:
```html
<div class="auth-bg signup-bg">
  <div class="signup-container">
    <!-- Info panel — full width on mobile, left column on md+ -->
    <div class="signup-info">
      ... (ArinEdge mission text, condensed)
    </div>
    <!-- Form panel -->
    <div class="signup-form">
      ... (signup form)
    </div>
  </div>
</div>
```

- [ ] **Refactor `signup.scss`** — responsive flex layout

```scss
@use '../../styles/variables' as *;
@use '../../styles/breakpoints' as *;

.signup-bg {
  padding: $space-6;

  @include respond-below(sm) { padding: $space-3; }
}

.signup-container {
  display: flex;
  width: 100%;
  max-width: 900px;
  border-radius: $radius-xl;
  overflow: hidden;
  box-shadow: $shadow-lg;

  @include respond-below(md) {
    flex-direction: column;
  }
}

.signup-info {
  flex: 1;
  background: $primary;
  padding: $space-8 $space-6;
  display: flex;
  flex-direction: column;
  justify-content: center;

  h4 {
    color: #fff;
    font-weight: 800;
    span { color: $secondary; }
  }

  .info-block {
    p:first-child {
      color: rgba(255,255,255,0.9);
      font-size: 0.78rem;
      font-weight: 600;
    }
    p:last-child {
      color: rgba(255,255,255,0.7);
      font-size: 0.72rem;
      font-weight: 400;
    }
  }

  @include respond-below(md) {
    padding: $space-4;
    .info-block { display: none; }
    .signup-mission-header { display: block; }
  }
}

.signup-form {
  flex: 1;
  background: #fff;
  padding: $space-6;

  @include respond-below(sm) { padding: $space-4; }
}
```

- [ ] **Refactor `forgot-password.html`** and **`reset-password.html`** — remove inline styles into SCSS classes

These are simple card forms. Move inline styles to component SCSS. Same pattern as login.

- [ ] **Build and verify**

Run: `npm run build`

- [ ] **Commit**

```bash
git add src/app/auth/
git commit -m "refactor: auth pages - remove inline styles, fix signup mobile layout"
```

---

### Task 7: Refactor dashboard and stat cards for responsiveness

**Files:**
- Modify: `src/app/pages/dashboard/dashboard.scss`
- (template stays, no major HTML changes needed)

- [ ] **Create `dashboard.scss`** — add responsive stat-value sizing

```scss
@use '../../../styles/variables' as *;

// Dashboard-specific overrides
// Stat cards already responsive via Bootstrap grid col-6 col-md-3
// Just ensure stat values don't clip at 320px

.stat-card {
  .stat-value {
    font-size: clamp(1.2rem, 4vw, 1.6rem);
  }
}

// Feature icons in dashboard cards
.feature-icon {
  width: 44px;
  height: 44px;
  border-radius: $radius-md;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.1rem;

  &.blue { background: rgba(8,33,64,0.08); color: $primary; }
  &.orange { background: rgba(249,136,34,0.1); color: $secondary; }
  &.green { background: rgba(67,199,115,0.1); color: $success; }
  &.gray { background: $gray-100; color: $gray-500; }
}

// Chart placeholders
.chart-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: $space-2;
  background: $gray-50;
  border: 1px dashed $gray-200;
  border-radius: $radius-md;
  color: $gray-400;
  font-size: map-get($type-scale, 'small');
  min-height: 200px;
  aspect-ratio: 16 / 9;
  width: 100%;

  i { opacity: 0.4; }
  span { font-size: 0.8rem; }
}
```

- [ ] **Build to verify**

Run: `npm run build`

- [ ] **Commit**

```bash
git add src/app/pages/dashboard/
git commit -m "refactor: dashboard responsive stat values and chart placeholders"
```

---

### Task 8: Refactor backtest page — fix form layout and add table-responsive

**Files:**
- Modify: `src/app/pages/backtest/backtest.html`
- Modify: `src/app/pages/backtest/backtest.scss`

- [ ] **Update `backtest.html`** — fix form row to stack on mobile

Change the form row from 4× `col-md-3` to responsive stacking:
```html
<div class="row g-2 mb-3">
  <div class="col-6 col-md-3">
    ...
  </div>
  <div class="col-6 col-md-3">
    ...
  </div>
  <div class="col-6 col-md-3">
    ...
  </div>
  <div class="col-6 col-md-3">
    ...
  </div>
</div>
```

This gives 2-column on mobile (< 576px: col-6 → 2 cols), 4-column on md+.

Add `w-auto` class to inline selects and inputs.

- [ ] **Create `backtest.scss`** — minimal, just imports

```scss
@use '../../../styles/variables' as *;
```

- [ ] **Build**

Run: `npm run build`

- [ ] **Commit**

```bash
git add src/app/pages/backtest/
git commit -m "refactor: backtest form responsive grid"
```

---

### Task 9: Refactor options page — fix table overflow and header wrapping

**Files:**
- Modify: `src/app/pages/options/options.html`
- Modify: `src/app/pages/options/options.scss`

- [ ] **Update `options.html`** — add table-responsive wrapper, fix header wrapping

Changes:
- Wrap table in `<div class="table-responsive">`
- Make the card header stack properly on mobile (move inline items)

Header fix:
```html
<div class="card-header d-flex flex-wrap align-items-center gap-2">
  <span class="fw-bold" style="color: var(--gray-900);">AAPL</span>
  <span class="text-success fw-semibold">$182.40</span>
  <small class="text-gray">+2.30 (1.28%)</small>
  <small class="text-gray">Exp: May 16, 2025</small>
  <div class="ms-md-auto d-flex gap-1">
    <button class="btn btn-outline-primary btn-sm">Calls</button>
    <button class="btn btn-outline-danger btn-sm">Puts</button>
  </div>
</div>
```

- [ ] **Create `options.scss`** — minimal, just imports

```scss
@use '../../../styles/variables' as *;
```

- [ ] **Build**

Run: `npm run build`

- [ ] **Commit**

```bash
git add src/app/pages/options/
git commit -m "refactor: options page - add table-responsive, fix header wrap"
```

---

### Task 10: Refactor nexus page — add table-responsive

**Files:**
- Modify: `src/app/pages/nexus/nexus.html`
- Modify: `src/app/pages/nexus/nexus.scss`

- [ ] **Update `nexus.html`** — wrap table in `.table-responsive`, remove inline styles from status dots

- [ ] **Create `nexus.scss`** — minimal

```scss
@use '../../../styles/variables' as *;
```

- [ ] **Build**

Run: `npm run build`

- [ ] **Commit**

```bash
git add src/app/pages/nexus/
git commit -m "refactor: nexus page - add table-responsive"
```

---

### Task 11: Refactor paper trade page — add table-responsive

**Files:**
- Modify: `src/app/pages/papertrade/papertrade.html`
- Modify: `src/app/pages/papertrade/papertrade.scss`

- [ ] **Update `papertrade.html`** — wrap positions table in `.table-responsive`, remove inline styles

- [ ] **Create `papertrade.scss`** — minimal

```scss
@use '../../../styles/variables' as *;
```

- [ ] **Build**

Run: `npm run build`

- [ ] **Commit**

```bash
git add src/app/pages/papertrade/
git commit -m "refactor: paper trade - add table-responsive"
```

---

### Task 12: Refactor profile page — responsive form layout

**Files:**
- Modify: `src/app/pages/profile/profile.html`
- Modify: `src/app/pages/profile/profile.scss`

- [ ] **Update `profile.html`** — remove inline styles, ensure form fields stack at mobile

Change password fields from `col-md-4` to:
```html
<div class="row g-3">
  <div class="col-sm-6 col-md-4">
    ...
  </div>
  ...
</div>
```

This gives: 1-col on xs, 2-col on sm, 3-col on md+.

- [ ] **Create `profile.scss`** — minimal

```scss
@use '../../../styles/variables' as *;
```

- [ ] **Build**

Run: `npm run build`

- [ ] **Commit**

```bash
git add src/app/pages/profile/
git commit -m "refactor: profile page - responsive form layout"
```

---

### Task 13: Refactor remaining pages — screener, balancer, kiyannet, analytics, expiry sub-pages

**Files:**
- Modify: `src/app/pages/screener/screener.scss`
- Modify: `src/app/pages/balancer/balancer.scss`
- Modify: `src/app/pages/kiyannet/kiyannet.scss`
- Modify: `src/app/pages/analytics/analytics.scss`
- Modify: all sub-page .scss files (empty, just need imports)

- [ ] **Create component SCSS files for all remaining pages**

Every page component needs a `.scss` file with at minimum the token import:
```scss
@use '../../../styles/variables' as *;
```

Files to create/update:
- `src/app/pages/screener/screener.scss`
- `src/app/pages/screener/vcp/screener-vcp.scss`
- `src/app/pages/screener/hawkes/screener-hawkes.scss`
- `src/app/pages/screener/volume/screener-volume.scss`
- `src/app/pages/screener/custom/screener-custom.scss`
- `src/app/pages/balancer/balancer.scss`
- `src/app/pages/balancer/hedge/balancer-hedge.scss`
- `src/app/pages/balancer/correlation/balancer-correlation.scss`
- `src/app/pages/balancer/pca/balancer-pca.scss`
- `src/app/pages/balancer/var/balancer-var.scss`
- `src/app/pages/kiyannet/kiyannet.scss`
- `src/app/pages/kiyannet/anomaly/kiyannet-anomaly.scss`
- `src/app/pages/kiyannet/news/kiyannet-news.scss`
- `src/app/pages/analytics/analytics.scss`
- `src/app/pages/expiry/calendar/expiry-calendar.scss`
- `src/app/pages/expiry/gamma/expiry-gamma.scss`
- `src/app/pages/expiry/surface/expiry-surface.scss`
- `src/app/pages/expiry/chain/expiry-chain.scss`
- `src/app/pages/backtest/strategy/backtest-strategy.scss`
- `src/app/pages/backtest/options/backtest-options.scss`
- `src/app/pages/backtest/stocks/backtest-stocks.scss`
- `src/app/pages/backtest/multi-asset/backtest-multi-asset.scss`

- [ ] **Build**

Run: `npm run build`

- [ ] **Commit**

```bash
git add src/app/pages/
git commit -m "refactor: add scss imports to all remaining page components"
```

---

### Task 14: Final global responsive audit and fixes

**Files:**
- Modify: `src/styles/_components.scss` (add responsive overrides)
- Modify: `src/styles/_layout.scss` (ensure auth-bg, page-header, footer are solid)

- [ ] **Audit all templates for remaining inline styles**

Systematically check each .html file for remaining `style="..."` attributes. Move any found into component SCSS.

- [ ] **Audit all templates for table-responsive wrappers**

Check: Nexus, Options, Paper Trade, Backtest — ensure all have `.table-responsive` wrappers.

- [ ] **Verify responsive breakpoints**

Run the app locally and test at each target breakpoint:
- 320px, 375px, 425px — check mobile layouts
- 768px, 820px — check tablet
- 1024px, 1280px, 1440px, 1920px — check desktop

- [ ] **Build production**

Run: `npm run build -- --configuration production`

Verify no SCSS warnings, no type errors, no build failures.

- [ ] **Commit**

```bash
git add src/
git commit -m "fix: final responsive audit - inline styles cleanup and verification"
```
