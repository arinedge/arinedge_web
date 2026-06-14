import { Routes } from '@angular/router';
import { AuthGuard } from './shared/guards/auth';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./auth/auth-page.component').then((m) => m.AuthPageComponent),
    data: { mode: 'login' },
  },
  {
    path: 'signup',
    loadComponent: () => import('./auth/auth-page.component').then((m) => m.AuthPageComponent),
    data: { mode: 'signup' },
  },
  {
    path: 'forgot-password',
    loadComponent: () => import('./auth/auth-page.component').then((m) => m.AuthPageComponent),
    data: { mode: 'forgot' },
  },
  {
    path: 'reset-password',
    loadComponent: () => import('./auth/auth-page.component').then((m) => m.AuthPageComponent),
    data: { mode: 'reset' },
  },
  {
    path: '',
    loadComponent: () => import('./layout/app-shell.component').then((m) => m.AppShellComponent),
    canActivate: [AuthGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', loadComponent: () => import('./pages/dashboard/dashboard-page.component').then((m) => m.DashboardPageComponent) },
      { path: 'kiyannet', loadComponent: () => import('./pages/kiyannet/kiyannet-page.component').then((m) => m.KiyannetPageComponent) },
      { path: 'nexus', loadComponent: () => import('./pages/nexus/nexus-page.component').then((m) => m.NexusPageComponent) },
      { path: 'options', loadComponent: () => import('./pages/options/options-page.component').then((m) => m.OptionsPageComponent) },
      { path: 'profile', loadComponent: () => import('./pages/profile/profile-page.component').then((m) => m.ProfilePageComponent) },
      {
        path: 'entity-graph',
        loadComponent: () => import('./shared/components/simple-page.component').then((m) => m.SimplePageComponent),
        data: {
          eyebrow: 'Entity Graph',
          title: 'Relationships, not isolated data points',
          description: 'Connect companies, sectors, suppliers, projects, and event co-occurrence.',
          kpis: [
            { label: 'Canonical entities', value: '12.8K', meta: 'Normalized', icon: 'fa-solid fa-diagram-project' },
            { label: 'Relationships', value: '54K', meta: 'Growing', icon: 'fa-solid fa-arrow-right-arrow-left' },
            { label: 'Influence paths', value: '1.2K', meta: 'Tracked', icon: 'fa-solid fa-route' },
            { label: 'Signals', value: '240', meta: 'Latest', icon: 'fa-solid fa-bolt' },
          ],
          cards: [
            { title: 'Company graph', description: 'Companies, sectors, competitors, suppliers, customers, promoters.', icon: 'fa-solid fa-network-wired' },
            { title: 'Event co-occurrence', description: 'Repeated pairing across news and market events.', icon: 'fa-solid fa-arrows-to-dot' },
            { title: 'Entity importance', description: 'Rank by mentions, market reaction, and centrality.', icon: 'fa-solid fa-ranking-star' },
          ],
        },
      },
      {
        path: 'risk',
        loadComponent: () => import('./shared/components/simple-page.component').then((m) => m.SimplePageComponent),
        data: {
          eyebrow: 'Risk Intelligence',
          title: 'Understand what can go wrong before it happens',
          description: 'Market stress, liquidity, correlation, and event risk modules.',
          pills: ['Market stress index', 'Volatility stress score', 'Liquidity risk score', 'Event risk score', 'Correlation risk score', 'Gap risk detector', 'Circuit proximity', 'Crash-risk early warning', 'Portfolio exposure risk', 'Stop-loss cluster estimate'],
        },
      },
      {
        path: 'alerts',
        loadComponent: () => import('./shared/components/simple-page.component').then((m) => m.SimplePageComponent),
        data: {
          eyebrow: 'Alerting',
          title: 'Explain the signal, not just the trigger',
          cards: [
            { title: 'Risk alert', description: 'Liquidity stress building.', icon: 'fa-solid fa-triangle-exclamation' },
            { title: 'Event alert', description: 'Order-win chain accelerating.', icon: 'fa-solid fa-link' },
            { title: 'Signal alert', description: 'Popular narrative disputed.', icon: 'fa-solid fa-circle-xmark' },
          ],
        },
      },
      {
        path: 'stocks',
        loadComponent: () => import('./shared/components/simple-page.component').then((m) => m.SimplePageComponent),
        data: {
          eyebrow: 'Stock Intelligence',
          title: 'Every stock page should explain the bull case, bear case, context, and risk',
          checklist: ['Bull case', 'Bear case', 'Key risks', 'Event chains', 'Competitors', 'Sector context', 'Valuation snapshot', 'Technical levels', 'Institutional activity', 'Options positioning', 'News intelligence', 'Historical similarity'],
        },
      },
      {
        path: 'stocks/:symbol',
        loadComponent: () => import('./shared/components/simple-page.component').then((m) => m.SimplePageComponent),
        data: {
          eyebrow: 'Stock Intelligence',
          title: 'Stock intelligence detail',
          description: 'Symbol-specific brief with the same evidence-first structure.',
          cards: [
            { title: 'Bull case', description: 'What would need to go right.', icon: 'fa-solid fa-arrow-trend-up' },
            { title: 'Bear case', description: 'What can break the thesis.', icon: 'fa-solid fa-arrow-trend-down' },
            { title: 'Risk context', description: 'Related events and market pressure.', icon: 'fa-solid fa-shield-halved' },
          ],
        },
      },
      { path: 'screener', loadComponent: () => import('./shared/components/simple-page.component').then((m) => m.SimplePageComponent), data: { eyebrow: 'Screener', title: 'Screening workbench', checklist: ['VCP pattern', 'Hawkes process', 'Abnormal volume', 'Custom scan'] } },
      { path: 'backtest', loadComponent: () => import('./shared/components/simple-page.component').then((m) => m.SimplePageComponent), data: { eyebrow: 'Backtest', title: 'Strategy experimentation workspace', checklist: ['Strategy', 'Options', 'Stocks', 'Multi-asset'] } },
      { path: 'balancer', loadComponent: () => import('./shared/components/simple-page.component').then((m) => m.SimplePageComponent), data: { eyebrow: 'Balancer', title: 'Portfolio risk management', cards: [{ title: 'VaR', description: 'Value at risk and CVaR analytics.', icon: 'fa-solid fa-chart-area' }, { title: 'PCA', description: 'Hidden concentration mapping.', icon: 'fa-solid fa-sitemap' }, { title: 'Correlation', description: 'Cross-asset heatmap.', icon: 'fa-solid fa-table-cells-large' }] } },
      { path: 'analytics', loadComponent: () => import('./shared/components/simple-page.component').then((m) => m.SimplePageComponent), data: { eyebrow: 'Analytics', title: 'Performance attribution', checklist: ['P&L reporting', 'Execution cost analysis', 'Risk-adjusted metrics', 'Equity curves'] } },
      { path: 'papertrade', loadComponent: () => import('./shared/components/simple-page.component').then((m) => m.SimplePageComponent), data: { eyebrow: 'Paper Trade', title: 'Virtual trading workspace', description: 'Placeholder until the live paper-trading flow is wired.' } },
      { path: 'kiyannet/news', loadComponent: () => import('./shared/components/simple-page.component').then((m) => m.SimplePageComponent), data: { eyebrow: 'Kiyannet News', title: 'News feed', description: 'Structured market headlines and extraction views.' } },
      { path: 'kiyannet/news/:id', loadComponent: () => import('./shared/components/simple-page.component').then((m) => m.SimplePageComponent), data: { eyebrow: 'Kiyannet News', title: 'News detail', description: 'Single article plus extraction context.' } },
      { path: 'backtest/strategy', loadComponent: () => import('./shared/components/simple-page.component').then((m) => m.SimplePageComponent), data: { eyebrow: 'Backtest', title: 'Strategy backtest', description: 'Multi-variable strategy optimizer.' } },
      { path: 'backtest/options', loadComponent: () => import('./shared/components/simple-page.component').then((m) => m.SimplePageComponent), data: { eyebrow: 'Backtest', title: 'Options backtest', description: 'Option strategies and Greeks backtest.' } },
      { path: 'backtest/stocks', loadComponent: () => import('./shared/components/simple-page.component').then((m) => m.SimplePageComponent), data: { eyebrow: 'Backtest', title: 'Stocks backtest', description: 'Equity and ETF historical simulation.' } },
      { path: 'backtest/multi-asset', loadComponent: () => import('./shared/components/simple-page.component').then((m) => m.SimplePageComponent), data: { eyebrow: 'Backtest', title: 'Multi-asset backtest', description: 'Cross-asset portfolio backtester.' } },
      { path: 'expiry-chain', redirectTo: 'options', pathMatch: 'full' },
      { path: 'expiry-surface', redirectTo: 'options', pathMatch: 'full' },
      { path: 'expiry-gamma', redirectTo: 'options', pathMatch: 'full' },
      { path: 'expiry-calendar', redirectTo: 'options', pathMatch: 'full' },
      { path: 'screener/vcp', loadComponent: () => import('./shared/components/simple-page.component').then((m) => m.SimplePageComponent), data: { eyebrow: 'Screener', title: 'VCP scan', description: 'Volatility contraction pattern scanner.' } },
      { path: 'screener/hawkes', loadComponent: () => import('./shared/components/simple-page.component').then((m) => m.SimplePageComponent), data: { eyebrow: 'Screener', title: 'Hawkes process', description: 'Contagion and cluster detection.' } },
      { path: 'screener/volume', loadComponent: () => import('./shared/components/simple-page.component').then((m) => m.SimplePageComponent), data: { eyebrow: 'Screener', title: 'Volume scan', description: 'Abnormal volume and accumulation scan.' } },
      { path: 'screener/custom', loadComponent: () => import('./shared/components/simple-page.component').then((m) => m.SimplePageComponent), data: { eyebrow: 'Screener', title: 'Custom scan', description: 'User-defined screening criteria.' } },
      { path: 'balancer/var', loadComponent: () => import('./shared/components/simple-page.component').then((m) => m.SimplePageComponent), data: { eyebrow: 'Balancer', title: 'VaR', description: 'Value at risk and CVaR analytics.' } },
      { path: 'balancer/pca', loadComponent: () => import('./shared/components/simple-page.component').then((m) => m.SimplePageComponent), data: { eyebrow: 'Balancer', title: 'PCA analysis', description: 'Hidden risk concentration mapping.' } },
      { path: 'balancer/correlation', loadComponent: () => import('./shared/components/simple-page.component').then((m) => m.SimplePageComponent), data: { eyebrow: 'Balancer', title: 'Correlation matrix', description: 'Cross-asset correlation heatmap.' } },
      { path: 'balancer/hedge', loadComponent: () => import('./shared/components/simple-page.component').then((m) => m.SimplePageComponent), data: { eyebrow: 'Balancer', title: 'Hedge optimizer', description: 'Minimum correlation hedge suggestions.' } },
    ],
  },
  { path: '**', redirectTo: '/dashboard' },
];
