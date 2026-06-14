import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild } from '@angular/core';
import * as echarts from 'echarts';

@Component({
  selector: 'app-nexus-page',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="ae-page">
      <div class="ae-section-title">
        <div>
          <p class="ae-eyebrow">Nexus Anomaly Intelligence</p>
          <h3>Something unusual is happening here</h3>
          <p class="ae-muted">Signal families, stress context, and market structure anomalies presented as readable intelligence.</p>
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
        <div class="col-12 col-xl-4">
          <div class="ae-card ae-chart-card h-100">
            <div class="ae-card-head">
              <div>
                <h3 class="h5 mb-1">Risk radar</h3>
                <p class="text-muted mb-0">Volatility, liquidity, event, correlation, gap, and options pressure.</p>
              </div>
            </div>
            <div #radar class="ae-chart"></div>
          </div>
        </div>
        <div class="col-12 col-xl-4">
          <div class="ae-card ae-chart-card h-100">
            <div class="ae-card-head">
              <div>
                <h3 class="h5 mb-1">Stress timeline</h3>
                <p class="text-muted mb-0">Detects unusual build-up.</p>
              </div>
            </div>
            <div #stress class="ae-chart"></div>
          </div>
        </div>
        <div class="col-12 col-xl-4">
          <div class="ae-card ae-chart-card h-100">
            <div class="ae-card-head">
              <div>
                <h3 class="h5 mb-1">Signal mix</h3>
                <p class="text-muted mb-0">Family distribution.</p>
              </div>
            </div>
            <div #mix class="ae-chart"></div>
          </div>
        </div>
      </div>

      <div class="ae-card mt-3">
        <div class="table-responsive">
          <table class="table ae-table align-middle">
            <thead>
              <tr>
                <th>Signal</th>
                <th>Family</th>
                <th>Severity</th>
                <th>Evidence</th>
                <th>Meaning</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let row of signals">
                <td>{{ row.signal }}</td>
                <td>{{ row.family }}</td>
                <td><span class="ae-badge" [ngClass]="row.tone">{{ row.severity }}</span></td>
                <td>{{ row.evidence }}</td>
                <td>{{ row.meaning }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  `,
})
export class NexusPageComponent implements AfterViewInit, OnDestroy {
  @ViewChild('radar') private radar!: ElementRef<HTMLDivElement>;
  @ViewChild('stress') private stress!: ElementRef<HTMLDivElement>;
  @ViewChild('mix') private mix!: ElementRef<HTMLDivElement>;

  readonly kpis = [
    { label: 'Stress score', value: '62', meta: 'Elevated', icon: 'fa-solid fa-shield-halved' },
    { label: 'Active anomalies', value: '18', meta: '6 new today', icon: 'fa-solid fa-bolt' },
    { label: 'Open episodes', value: '7', meta: '3 in watch', icon: 'fa-solid fa-layer-group' },
    { label: 'Data quality', value: '98%', meta: 'Fresh', icon: 'fa-solid fa-circle-check' },
  ];

  readonly signals = [
    { signal: 'IV spike', family: 'Volatility', severity: 'Alert', tone: 'alert', evidence: 'ATM IV +18%, RV flat', meaning: 'Risk is being priced before price confirms.' },
    { signal: 'PCR extreme', family: 'Options', severity: 'Warning', tone: 'warning', evidence: 'PCR OI 0.38', meaning: 'Positioning is one-sided and fragile.' },
    { signal: 'FII/DII divergence', family: 'Flow', severity: 'Info', tone: 'info', evidence: 'FII selling, DII absorbing', meaning: 'Institutional pressure is split.' },
    { signal: 'Entity velocity spike', family: 'News', severity: 'Warning', tone: 'warning', evidence: 'Mentions 4.2x baseline', meaning: 'A market narrative is forming.' },
  ];

  private radarChart?: echarts.ECharts;
  private stressChart?: echarts.ECharts;
  private mixChart?: echarts.ECharts;

  ngAfterViewInit(): void {
    this.radarChart = echarts.init(this.radar.nativeElement);
    this.stressChart = echarts.init(this.stress.nativeElement);
    this.mixChart = echarts.init(this.mix.nativeElement);
    this.radarChart.setOption({
      color: ['#006DFF'],
      radar: {
        indicator: [
          { name: 'Volatility', max: 100 },
          { name: 'Liquidity', max: 100 },
          { name: 'Event', max: 100 },
          { name: 'Correlation', max: 100 },
          { name: 'Gap', max: 100 },
          { name: 'Options', max: 100 },
        ],
        axisName: { color: '#64748B' },
        splitLine: { lineStyle: { color: '#E2E8F0' } },
        splitArea: { areaStyle: { color: ['#FFFFFF', '#F8FAFC'] } },
        axisLine: { lineStyle: { color: '#CBD5E1' } },
      },
      series: [{ type: 'radar', areaStyle: { opacity: 0.08 }, data: [{ value: [72, 44, 66, 58, 52, 79], name: 'Current' }] }],
    });
    this.stressChart.setOption({
      color: ['#006DFF', '#F59E0B'],
      grid: { left: 36, right: 16, top: 24, bottom: 28 },
      xAxis: { type: 'category', boundaryGap: false, data: ['09:15', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00'], axisLabel: { color: '#64748B' } },
      yAxis: { type: 'value', min: 0, max: 100, splitLine: { lineStyle: { color: '#EEF2F7' } }, axisLabel: { color: '#64748B' } },
      series: [
        { name: 'Stress', type: 'line', smooth: true, data: [34, 41, 49, 58, 64, 68, 63], lineStyle: { width: 3 } },
        { name: 'Pressure', type: 'line', smooth: true, data: [28, 35, 40, 51, 57, 61, 58], lineStyle: { width: 3 } },
      ],
    });
    this.mixChart.setOption({
      color: ['#006DFF', '#009DFF', '#0F9F6E', '#F59E0B', '#DC2626'],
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
    this.radarChart?.dispose();
    this.stressChart?.dispose();
    this.mixChart?.dispose();
  }

  private readonly onResize = () => {
    this.radarChart?.resize();
    this.stressChart?.resize();
    this.mixChart?.resize();
  };
}
