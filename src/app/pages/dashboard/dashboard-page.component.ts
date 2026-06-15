import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild, inject } from '@angular/core';
import * as echarts from 'echarts';
import { MarketDataService } from '../../shared/services/market-data';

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

      <div class="row g-3">
        <div class="col-12 col-xl-8">
          <div class="ae-card ae-chart-card">
            <div class="ae-card-head">
              <div>
                <h3 class="h5 mb-1">Market stress timeline</h3>
                <p class="text-muted mb-0">Template-aligned line chart showing stress and volatility pressure.</p>
              </div>
              <span class="ae-chip px-3 py-2">ECharts</span>
            </div>
            <div #stressChart class="ae-chart"></div>
          </div>
        </div>
        <div class="col-12 col-xl-4">
          <div class="ae-card ae-chart-card">
            <div class="ae-card-head">
              <div>
                <h3 class="h5 mb-1">Signal mix</h3>
                <p class="text-muted mb-0">Current family distribution.</p>
              </div>
            </div>
            <div #mixChart class="ae-chart"></div>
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
  @ViewChild('stressChart') private stressChart!: ElementRef<HTMLDivElement>;
  @ViewChild('mixChart') private mixChart!: ElementRef<HTMLDivElement>;

  readonly marketRows: any[] = [];
  readonly kpis = [
    { label: 'Active anomalies', value: '47', meta: '+12 since open', icon: 'fa-solid fa-bolt' },
    { label: 'Event chains', value: '18', meta: '5 high-confidence', icon: 'fa-solid fa-link' },
    { label: 'Market stress', value: '62', meta: 'Elevated, not critical', icon: 'fa-solid fa-shield-halved' },
    { label: 'Signals checked', value: '31', meta: '4 disputed', icon: 'fa-solid fa-circle-check' },
  ];

  marketStatus = 'Loading';
  lastUpdated = 'now';

  private readonly marketData = inject(MarketDataService);
  private stress?: echarts.ECharts;
  private mix?: echarts.ECharts;

  constructor() {
    this.marketData.marketData$.subscribe((data) => {
      this.marketStatus = data.status || 'Unknown';
      this.lastUpdated = data.last_updated ? new Date(data.last_updated).toLocaleTimeString() : 'just now';
      this.marketRows.splice(0, this.marketRows.length, ...(data.indices || []));
    });
  }

  ngAfterViewInit(): void {
    this.stress = echarts.init(this.stressChart.nativeElement);
    this.mix = echarts.init(this.mixChart.nativeElement);
    this.stress.setOption({
      color: ['#006DFF', '#F59E0B'],
      tooltip: { trigger: 'axis' },
      grid: { left: 40, right: 16, top: 24, bottom: 28 },
      xAxis: { type: 'category', boundaryGap: false, data: ['09:15', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00'], axisLabel: { color: '#64748B' } },
      yAxis: { type: 'value', min: 0, max: 100, splitLine: { lineStyle: { color: '#EEF2F7' } }, axisLabel: { color: '#64748B' } },
      series: [
        { name: 'Stress score', type: 'line', smooth: true, symbolSize: 7, data: [34, 39, 48, 54, 62, 66, 62], lineStyle: { width: 3 } },
        { name: 'Volatility', type: 'line', smooth: true, symbolSize: 7, data: [28, 35, 37, 52, 57, 61, 59], lineStyle: { width: 3 } },
      ],
    });
    this.mix.setOption({
      color: ['#006DFF', '#009DFF', '#0F9F6E', '#F59E0B', '#DC2626'],
      tooltip: { trigger: 'item' },
      series: [{ type: 'pie', radius: ['45%', '70%'], center: ['50%', '45%'], label: { formatter: '{b}' }, data: [
        { value: 26, name: 'Options' },
        { value: 18, name: 'News' },
        { value: 14, name: 'Risk' },
        { value: 10, name: 'Flow' },
        { value: 8, name: 'Quality' },
      ] }],
    });
    window.addEventListener('resize', this.onResize);
  }

  ngOnDestroy(): void {
    window.removeEventListener('resize', this.onResize);
    this.stress?.dispose();
    this.mix?.dispose();
  }

  private readonly onResize = () => {
    this.stress?.resize();
    this.mix?.resize();
  };
}
