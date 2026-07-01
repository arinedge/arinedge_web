import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild, inject } from '@angular/core';
import { MarketDataService } from '../../shared/services/market-data';
import { NseStockDatafeed } from './tradingview-datafeed';

declare global {
  interface Window {
    TradingView?: {
      widget: new (options: Record<string, unknown>) => { remove: () => void };
    };
  }
}

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="ae-page">
      <div class="ae-section-title">
        <div>
          <p class="ae-eyebrow">Market Intelligence</p>
          <h3>Market Intelligence Control Room</h3>
          <p class="ae-muted">Live index data, anomaly context, event chains, and risk signals arranged in a calm, evidence-first interface.</p>
        </div>
      </div>

      <div class="row g-3 mb-3">
        <div class="col-6 col-xl-3" *ngFor="let item of kpis">
          <div class="ae-card ae-kpi">
            <div class="ae-kpi-icon"><i [class]="item.icon"></i></div>
            <div>
              <span class="d-block text-muted small">{{ item.label }}</span>
              <strong class="d-block fs-2">{{ item.value }}</strong>
              <small class="text-muted">{{ item.meta }}</small>
            </div>
          </div>
        </div>
      </div>

      <div class="ae-card ae-trading-chart-card">
        <div class="ae-card-head">
          <div>
            <div class="d-flex align-items-center gap-2 mb-1">
              <h3 class="h5 mb-0">NSE advanced chart</h3>
              <span class="ae-chip">Search enabled</span>
              <span class="ae-chip ae-chip-muted">EOD</span>
            </div>
            <p class="text-muted mb-0">Search NSE symbols and load verified OHLCV history from the stock_prices table. Indicators, drawings, chart types, and templates are available in the toolbar.</p>
          </div>
        </div>
        <div class="ae-trading-chart-shell">
          <div #advancedChart class="ae-trading-chart" aria-label="Searchable NSE advanced financial chart"></div>
          <div *ngIf="chartError" class="ae-chart-error">
            <i class="fa-solid fa-triangle-exclamation"></i>
            <span>{{ chartError }}</span>
          </div>
        </div>
      </div>

      <div class="ae-card mt-3">
        <div class="ae-card-head">
          <div>
            <h3 class="h5 mb-1">Live index snapshot</h3>
            <p class="text-muted mb-0">Pulled from the market data service.</p>
          </div>
        </div>
        <div class="table-responsive">
          <table class="table ae-table ae-table-fixed align-middle">
            <colgroup>
              <col style="width: 26%" />
              <col style="width: 18%" />
              <col style="width: 18%" />
              <col style="width: 18%" />
              <col style="width: 20%" />
            </colgroup>
            <thead>
              <tr>
                <th>Symbol</th>
                <th>Last</th>
                <th>Change</th>
                <th>Change %</th>
                <th>Source</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let row of marketRows">
                <td>{{ row.symbol }}</td>
                <td>{{ row.last_price | number:'1.2-2' }}</td>
                <td [class.text-success]="row.change > 0" [class.text-danger]="row.change < 0">{{ row.change | number:'1.2-2' }}</td>
                <td [class.text-success]="row.change_percent > 0" [class.text-danger]="row.change_percent < 0">{{ row.change_percent | number:'1.2-2' }}%</td>
                <td>{{ row.source }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  `,
})
export class DashboardPageComponent implements AfterViewInit, OnDestroy {
  @ViewChild('advancedChart') private advancedChart!: ElementRef<HTMLDivElement>;

  readonly marketRows: any[] = [];
  readonly kpis = [
    { label: 'Active anomalies', value: '47', meta: '+12 since open', icon: 'fa-solid fa-bolt' },
    { label: 'Event chains', value: '18', meta: '5 high-confidence', icon: 'fa-solid fa-link' },
    { label: 'Market stress', value: '62', meta: 'Elevated, not critical', icon: 'fa-solid fa-shield-halved' },
    { label: 'Signals checked', value: '31', meta: '4 disputed', icon: 'fa-solid fa-circle-check' },
  ];

  marketStatus = 'Loading';
  lastUpdated = 'now';
  chartError = '';

  private readonly marketData = inject(MarketDataService);
  private chartWidget?: { remove: () => void };

  constructor() {
    this.marketData.marketData$.subscribe((data) => {
      this.marketStatus = data.status || 'Unknown';
      this.lastUpdated = data.last_updated ? new Date(data.last_updated).toLocaleTimeString() : 'just now';
      this.marketRows.splice(0, this.marketRows.length, ...(data.indices || []));
    });
  }

  async ngAfterViewInit(): Promise<void> {
    try {
      await this.loadChartLibrary();
      if (!window.TradingView) throw new Error('TradingView Advanced Charts did not initialize.');

      this.chartWidget = new window.TradingView.widget({
        container: this.advancedChart.nativeElement,
        library_path: '/charting_library/',
        datafeed: new NseStockDatafeed(),
        symbol: 'NSE:HDFCBANK',
        interval: '1D',
        locale: 'en',
        timezone: 'Asia/Kolkata',
        theme: 'light',
        autosize: true,
        fullscreen: false,
        client_id: 'arinedge.com',
        user_id: 'dashboard_user',
        enabled_features: ['header_in_fullscreen_mode'],
        disabled_features: ['use_localstorage_for_settings'],
        favorites: {
          intervals: ['1D', '1W', '1M'],
        },
        loading_screen: { backgroundColor: '#ffffff', foregroundColor: '#006dff' },
        overrides: {
          'paneProperties.background': '#ffffff',
          'paneProperties.vertGridProperties.color': '#eef2f7',
          'paneProperties.horzGridProperties.color': '#eef2f7',
          'scalesProperties.textColor': '#64748b',
        },
      });
    } catch (error) {
      this.chartError = error instanceof Error ? error.message : 'Unable to initialize the advanced chart.';
    }
  }

  ngOnDestroy(): void {
    this.chartWidget?.remove();
  }

  private loadChartLibrary(): Promise<void> {
    if (window.TradingView) return Promise.resolve();

    return new Promise((resolve, reject) => {
      const existing = document.querySelector<HTMLScriptElement>('script[data-tradingview-library]');
      if (existing) {
        existing.addEventListener('load', () => resolve(), { once: true });
        existing.addEventListener('error', () => reject(new Error('Unable to load Advanced Charts assets.')), { once: true });
        return;
      }

      const script = document.createElement('script');
      script.src = '/charting_library/charting_library.standalone.js';
      script.async = true;
      script.dataset['tradingviewLibrary'] = 'true';
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Unable to load Advanced Charts assets.'));
      document.head.appendChild(script);
    });
  }
}
