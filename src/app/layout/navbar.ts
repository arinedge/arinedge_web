import { Component, HostListener } from '@angular/core';
import { RouterLink, Router } from '@angular/router';
import { AuthService } from '../shared/services/auth';

export interface NavItem {
  path?: string;
  label: string;
  icon: string;
  children?: { path: string; label: string; description: string }[];
}

@Component({
  selector: 'app-navbar',
  imports: [RouterLink],
  templateUrl: './navbar.html',
  styleUrl: './navbar.scss',
})
export class Navbar {
  isNavbarCollapsed = true;
  userMenuOpen = false;
  activeDropdown: string | null = null;
  hoverTimeout: any;

  navItems: NavItem[] = [
    { path: '/dashboard', label: 'Dashboard', icon: 'fa fa-tachometer' },
    {
      label: 'Kiyannet', icon: 'fa fa-sitemap',
      children: [
        { path: '/kiyannet', label: 'Event Graph', description: 'Visual knowledge graph of connected events' },
        { path: '/kiyannet-anomaly', label: 'Anomaly Detector', description: 'LLM divergence & contagion scans' },
        { path: '/kiyannet-news', label: 'News Feed', description: 'Structured SPO triples from live RSS' },
      ],
    },
    {
      label: 'Backtest', icon: 'fa fa-flask',
      children: [
        { path: '/backtest-strategy', label: 'Strategy Backtest', description: 'Multi-variable strategy optimizer' },
        { path: '/backtest-options', label: 'Options Backtest', description: 'Option strategies & Greeks backtest' },
        { path: '/backtest-stocks', label: 'Stocks Backtest', description: 'Equity & ETF historical simulation' },
        { path: '/backtest-multi-asset', label: 'Multi-Asset', description: 'Cross-asset portfolio backtester' },
      ],
    },
    { path: '/papertrade', label: 'Paper Trade', icon: 'fa fa-file-text' },
    {
      label: 'Expiry', icon: 'fa fa-calendar',
      children: [
        { path: '/expiry-chain', label: 'Options Chain', description: 'Real-time option chain with analytics' },
        { path: '/expiry-surface', label: 'IV Surface', description: '3D implied volatility surface' },
        { path: '/expiry-gamma', label: 'Gamma Exposure', description: 'GEX levels & dealer positioning' },
        { path: '/expiry-calendar', label: 'Expiry Calendar', description: 'Event-driven expiry roadmap' },
      ],
    },
    {
      label: 'Balancer', icon: 'fa fa-balance-scale',
      children: [
        { path: '/balancer-var', label: 'Portfolio VaR', description: 'Value at Risk & CVaR analytics' },
        { path: '/balancer-pca', label: 'PCA Analysis', description: 'Hidden risk concentration mapping' },
        { path: '/balancer-correlation', label: 'Correlation Matrix', description: 'Cross-asset correlation heatmap' },
        { path: '/balancer-hedge', label: 'Hedge Optimizer', description: 'Minimum correlation hedge suggestions' },
      ],
    },
    {
      label: 'Screener', icon: 'fa fa-filter',
      children: [
        { path: '/screener-vcp', label: 'VCP Pattern', description: 'Volatility contraction pattern scanner' },
        { path: '/screener-hawkes', label: 'Hawkes Process', description: 'Contagion & cluster detection' },
        { path: '/screener-volume', label: 'Volume Scan', description: 'Abnormal volume & accumulation scan' },
        { path: '/screener-custom', label: 'Custom Scan', description: 'User-defined screening criteria' },
      ],
    },
    { path: '/nexus', label: 'Nexus', icon: 'fa fa-link' },
    { path: '/analytics', label: 'Analytics', icon: 'fa fa-pie-chart' },
  ];

  constructor(public authService: AuthService, private router: Router) {}

  isActive(item: NavItem): boolean {
    const url = this.router.url.split('?')[0].split('#')[0];

    if (item.children) {
      return item.children.some(child => url === child.path || url.startsWith(child.path + '/'));
    }

    return url === item.path || url === item.path + '/';
  }

  onMouseEnter(label: string): void {
    clearTimeout(this.hoverTimeout);
    this.activeDropdown = label;
  }

  onMouseLeave(): void {
    this.hoverTimeout = setTimeout(() => {
      this.activeDropdown = null;
    }, 150);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.dropdown') && !target.closest('.nav-dropdown')) {
      this.userMenuOpen = false;
    }
  }

  logout(): void {
    this.authService.logout();
    this.userMenuOpen = false;
    this.isNavbarCollapsed = true;
  }
}
