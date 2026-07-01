import { CommonModule } from '@angular/common';
import { Component, ElementRef, HostListener, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { combineLatest, map, timer } from 'rxjs';
import { AuthService } from '../shared/services/auth';
import { MarketDataService } from '../shared/services/market-data';
import { LayoutStateService } from '../core/services/layout-state.service';

interface MarketChipVm {
  symbol: string;
  label: string;
  lastPrice: string;
  change: string;
  changePercent: string;
  direction: 'up' | 'down' | 'flat';
}

interface TopbarAlertVm {
  title: string;
  detail: string;
  tone: 'success' | 'warning' | 'info' | 'danger';
}

interface TopbarVm {
  chips: MarketChipVm[];
  marketOpen: boolean;
  sessionTime: string;
  alert: TopbarAlertVm;
}

const MARKET_ORDER = ['NIFTY_50', 'BANK_NIFTY', 'FIN_NIFTY', 'SENSEX'];

const MARKET_LABELS: Record<string, string> = {
  NIFTY_50: 'NIFTY 50',
  BANK_NIFTY: 'BANK NIFTY',
  FIN_NIFTY: 'FIN NIFTY',
  SENSEX: 'SENSEX',
};

const ALERTS: TopbarAlertVm[] = [
  { title: 'Huge order detected', detail: 'NIFTY 25000CE print hit the tape with unusual size.', tone: 'warning' },
  { title: 'Resistance broken', detail: 'SBIN broke intraday resistance and is holding above the pivot.', tone: 'success' },
  { title: 'Flow spike', detail: 'Bank Nifty order flow is accelerating near the open.', tone: 'info' },
  { title: 'Policy flash', detail: 'RBI commentary moved rate-cut expectations marginally.', tone: 'danger' },
];

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <header class="ae-topbar">
      <button class="ae-icon-btn d-lg-none" type="button" (click)="layout.toggleSidebar()">
        <i class="fa-solid fa-bars"></i>
      </button>

      <div class="ae-search d-none d-md-flex">
        <i class="fa-solid fa-magnifying-glass"></i>
        <input type="search" placeholder="Search entities, events, sectors, signals..." />
      </div>

      @if (topbarVm$ | async; as vm) {
        <div class="ae-alert-ticker d-none d-lg-flex" [ngClass]="'is-' + vm.alert.tone">
          <span class="ae-alert-badge">Nexus</span>
          <div class="ae-alert-ticker-body">
            <strong>{{ vm.alert.title }}</strong>
            <p>{{ vm.alert.detail }}</p>
          </div>
        </div>

        <div class="ae-market-strip flex-grow-1">
          @for (chip of vm.chips; track chip.symbol) {
            <div class="ae-market-chip" [class.is-up]="chip.direction === 'up'" [class.is-down]="chip.direction === 'down'">
              <span class="ae-market-chip-label">{{ chip.label }}</span>
              <strong>{{ chip.lastPrice }}</strong>
              <small>
                <span class="ae-market-chip-change" [class.up]="chip.direction === 'up'" [class.down]="chip.direction === 'down'">{{ chip.change }}</span>
                <span class="ae-market-chip-percent" [class.up]="chip.direction === 'up'" [class.down]="chip.direction === 'down'">{{ chip.changePercent }}</span>
              </small>
            </div>
          }
        </div>

        <div class="ae-market-session" [class.is-open]="vm.marketOpen" [class.is-closed]="!vm.marketOpen">
          <strong>{{ vm.sessionTime }}</strong>
          <span>{{ vm.marketOpen ? 'OPEN' : 'CLOSED' }}</span>
        </div>
      }

      <div class="ae-user-menu-wrap" #userMenuWrap>
        <button class="ae-user-btn" type="button" (click)="toggleUserMenu($event)" title="Account menu" aria-label="Account menu" aria-haspopup="menu" [attr.aria-expanded]="userMenuOpen">
          <span class="ae-user-orb" aria-hidden="true">
            <span class="ae-user-mark fw-bold text-uppercase">{{ (auth.user()?.name || auth.user()?.username || 'U').slice(0, 1) }}</span>
          </span>
          <span class="ae-user-caret" aria-hidden="true">
            <i class="fa-solid fa-chevron-down ae-user-chevron"></i>
          </span>
        </button>

        @if (userMenuOpen) {
          <div class="ae-user-menu" role="menu" aria-label="Account menu">
            <div class="ae-user-menu-head">
              <span class="ae-user-menu-avatar">{{ (auth.user()?.name || auth.user()?.username || 'U').slice(0, 1) }}</span>
              <div>
                <strong>{{ auth.user()?.name || auth.user()?.username || 'User' }}</strong>
                <span>{{ auth.user()?.email || '' }}</span>
              </div>
            </div>
            <div class="ae-user-menu-divider"></div>
            <a routerLink="/profile" class="ae-user-menu-item" role="menuitem" (click)="closeUserMenu()">
              <i class="fa-regular fa-user"></i>
              <span>Profile</span>
            </a>
            <a routerLink="/profile" class="ae-user-menu-item" role="menuitem" (click)="closeUserMenu()">
              <i class="fa-solid fa-gear"></i>
              <span>Settings</span>
            </a>
            <a routerLink="/profile" class="ae-user-menu-item" role="menuitem" (click)="closeUserMenu()">
              <i class="fa-solid fa-crown ae-crown"></i>
              <span>Plan & billing</span>
            </a>
            <div class="ae-user-menu-divider"></div>
            <a class="ae-user-menu-item ae-user-menu-logout" role="menuitem" (click)="logout()">
              <i class="fa-solid fa-right-from-bracket"></i>
              <span>Sign out</span>
            </a>
          </div>
        }
      </div>
    </header>
  `,
  styles: [`
    .ae-search {
      min-width: 0;
      width: min(26vw, 300px);
      height: 36px;
      padding: 0 11px;
    }

    .ae-search input {
      font-size: 0.84rem;
    }

    .ae-alert-ticker {
      flex: 0 0 auto;
      min-width: 260px;
      max-width: 340px;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 10px;
      border: 1px solid #e5e7eb;
      border-radius: 14px;
      background: #fff;
      overflow: hidden;
      position: relative;
      border-left-width: 3px;
    }

    .ae-alert-badge {
      flex: 0 0 auto;
      min-width: 50px;
      height: 22px;
      border-radius: 999px;
      display: grid;
      place-items: center;
      font-size: 0.62rem;
      font-weight: 900;
      letter-spacing: 0.12em;
      text-transform: uppercase;
    }

    .ae-alert-ticker-body {
      min-width: 0;
      display: grid;
      gap: 1px;
      transition: transform 180ms ease, opacity 180ms ease;
    }

    .ae-alert-ticker-body strong {
      color: var(--ae-navy);
      font-size: 0.8rem;
      font-weight: 900;
      line-height: 1.1;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .ae-alert-ticker-body p {
      margin: 0;
      color: var(--ae-muted);
      font-size: 0.66rem;
      line-height: 1.15;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .ae-alert-ticker.is-warning {
      border-color: rgba(245, 158, 11, 0.22);
      border-left-color: #f59e0b;
      background: linear-gradient(180deg, #fffdf8 0%, #fff 100%);
    }

    .ae-alert-ticker.is-warning .ae-alert-badge {
      background: rgba(245, 158, 11, 0.12);
      color: #b45309;
    }

    .ae-alert-ticker.is-success {
      border-color: rgba(15, 159, 110, 0.22);
      border-left-color: #0f9f6e;
      background: linear-gradient(180deg, #f8fffb 0%, #fff 100%);
    }

    .ae-alert-ticker.is-success .ae-alert-badge {
      background: rgba(15, 159, 110, 0.12);
      color: var(--ae-green);
    }

    .ae-alert-ticker.is-info {
      border-color: rgba(0, 109, 255, 0.22);
      border-left-color: #006dff;
      background: linear-gradient(180deg, #f8fbff 0%, #fff 100%);
    }

    .ae-alert-ticker.is-info .ae-alert-badge {
      background: rgba(0, 109, 255, 0.12);
      color: var(--ae-blue);
    }

    .ae-alert-ticker.is-danger {
      border-color: rgba(220, 38, 38, 0.22);
      border-left-color: #dc2626;
      background: linear-gradient(180deg, #fff8f8 0%, #fff 100%);
    }

    .ae-alert-ticker.is-danger .ae-alert-badge {
      background: rgba(220, 38, 38, 0.12);
      color: var(--ae-red);
    }

    .ae-user-btn {
      min-height: 36px;
      padding: 3px 3px 3px 3px;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      background: #fff;
      display: inline-flex;
      align-items: center;
      gap: 0;
      transition: border-color 140ms ease, box-shadow 140ms ease;
      cursor: pointer;
    }

    .ae-user-btn:hover {
      border-color: #cbd5e1;
      box-shadow: 0 1px 4px rgba(15, 23, 42, 0.06);
    }

    .ae-user-orb {
      width: 28px;
      height: 28px;
      border-radius: 8px;
      display: grid;
      place-items: center;
      background: #eef2ff;
      color: #4338ca;
      flex: 0 0 auto;
    }

    .ae-user-mark {
      font-size: 0.72rem;
      font-weight: 800;
      line-height: 1;
    }

    .ae-user-caret {
      display: grid;
      place-items: center;
      width: 20px;
      align-self: stretch;
    }

    .ae-user-chevron {
      font-size: 0.6rem;
      color: #94a3b8;
      transition: transform 180ms ease;
    }

    .ae-user-btn[aria-expanded="true"] .ae-user-chevron {
      transform: rotate(180deg);
    }

    .ae-user-menu-wrap {
      position: relative;
      flex: 0 0 auto;
    }

    .ae-user-menu {
      position: absolute;
      top: calc(100% + 6px);
      right: 0;
      min-width: 210px;
      padding: 6px;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      background: #fff;
      box-shadow: 0 12px 32px rgba(15, 23, 42, 0.1);
      z-index: 1060;
    }

    .ae-user-menu-head {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 8px 10px;
    }

    .ae-user-menu-head div {
      display: grid;
      gap: 1px;
    }

    .ae-user-menu-head strong {
      font-size: 0.82rem;
      font-weight: 700;
      color: var(--ae-navy);
    }

    .ae-user-menu-head span {
      font-size: 0.72rem;
      color: var(--ae-muted);
    }

    .ae-user-menu-avatar {
      width: 32px;
      height: 32px;
      border-radius: 8px;
      display: grid;
      place-items: center;
      background: #eef2ff;
      color: #4338ca;
      font-size: 0.72rem;
      font-weight: 800;
      flex: 0 0 auto;
    }

    .ae-user-menu-item {
      display: flex;
      align-items: center;
      gap: 11px;
      padding: 8px 10px;
      border-radius: 8px;
      color: #334155;
      text-decoration: none;
      font-size: 0.82rem;
      font-weight: 600;
      transition: background-color 120ms ease;
    }

    .ae-user-menu-item i {
      width: 16px;
      text-align: center;
      color: var(--ae-muted);
      font-size: 0.82rem;
    }

    .ae-user-menu-item:hover {
      background: #f8fafc;
    }

    .ae-user-menu-logout {
      color: #dc2626;
    }

    .ae-user-menu-logout i {
      color: #dc2626;
    }

    .ae-user-menu-divider {
      height: 1px;
      margin: 4px 6px;
      background: #e2e8f0;
    }

    .ae-crown {
      color: #d4af37 !important;
    }

    .ae-market-session {
      display: inline-flex;
      flex-direction: column;
      justify-content: center;
      align-items: flex-end;
      gap: 1px;
      width: fit-content;
      min-width: 0;
      padding: 4px 8px;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      background: #fff;
      line-height: 1.05;
      flex: 0 0 auto;
    }

    .ae-market-session span {
      font-size: 0.63rem;
      font-weight: 900;
      letter-spacing: 0.14em;
      text-transform: uppercase;
    }

    .ae-market-session strong {
      font-size: 0.8rem;
      font-weight: 900;
      letter-spacing: -0.01em;
    }

    .ae-market-session.is-open {
      border-color: rgba(15, 159, 110, 0.2);
      background: #f4fbf8;
    }

    .ae-market-session.is-open span,
    .ae-market-session.is-open strong {
      color: var(--ae-green);
    }

    .ae-market-session.is-closed {
      border-color: rgba(220, 38, 38, 0.18);
      background: #fff7f7;
    }

    .ae-market-session.is-closed span,
    .ae-market-session.is-closed strong {
      color: var(--ae-red);
    }

    .ae-market-chip-label {
      display: block;
      color: var(--ae-navy);
      font-size: 0.66rem;
      font-weight: 850;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      line-height: 1;
    }

  `],
})
export class TopbarComponent {
  readonly auth = inject(AuthService);
  readonly layout = inject(LayoutStateService);
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly marketData = inject(MarketDataService);
  private readonly clock$ = timer(0, 30000).pipe(map(() => new Date()));
  private readonly alert$ = timer(0, 4000).pipe(map((tick) => ALERTS[tick % ALERTS.length]));
  userMenuOpen = false;

  readonly topbarVm$ = combineLatest([this.marketData.marketData$, this.clock$, this.alert$]).pipe(
    map(([data, now, alert]) => {
      const indices = data.indices || [];
      const marketOpen = this.isMarketOpen(data.market_status?.['NSE']?.status || '');
      const sessionTime = this.formatTime(now);
      const chips = MARKET_ORDER
        .map((symbol) => indices.find((item) => item.symbol === symbol))
        .filter((item): item is NonNullable<typeof item> => Boolean(item))
        .map((market) => {
          const change = market.change ?? 0;
          const percent = market.change_percent ?? 0;
          return {
            symbol: market.symbol,
            label: MARKET_LABELS[market.symbol] || market.symbol.replace(/_/g, ' '),
            lastPrice: Number(market.last_price || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
            change: `${change >= 0 ? '+' : ''}${change.toFixed(2)}`,
            changePercent: `${percent >= 0 ? '+' : ''}${percent.toFixed(2)}%`,
            direction: change > 0 ? 'up' : change < 0 ? 'down' : 'flat',
          } as MarketChipVm;
        }) as MarketChipVm[];
      return { chips, marketOpen, sessionTime, alert } as TopbarVm;
    })
  );

  private isMarketOpen(status: string): boolean {
    const normalized = (status || '').toUpperCase();
    return ['NORMAL_OPEN', 'PRE_OPEN', 'AUCTION', 'CLOSING'].includes(normalized);
  }

  logout(): void {
    this.auth.logout();
    this.userMenuOpen = false;
  }

  toggleUserMenu(event: MouseEvent): void {
    event.stopPropagation();
    this.userMenuOpen = !this.userMenuOpen;
  }

  closeUserMenu(): void {
    this.userMenuOpen = false;
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as Node | null;
    if (target && !this.host.nativeElement.contains(target)) {
      this.userMenuOpen = false;
    }
  }

  private formatTime(date: Date): string {
    return new Intl.DateTimeFormat('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(date);
  }
}
