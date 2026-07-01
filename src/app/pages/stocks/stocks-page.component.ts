import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription, debounceTime, distinctUntilChanged, Subject } from 'rxjs';
import { environment } from '../../../environments/environment';
import { NseStockDatafeed } from '../dashboard/tradingview-datafeed';
import { StockEchartComponent } from './stock-echart.component';
import type { EChartsOption } from 'echarts';

interface SearchItem {
  symbol: string;
  company_name: string;
  sector?: string | null;
}

interface WorkspaceTab {
  id: string;
  label: string;
  available: boolean;
  reason?: string | null;
}

@Component({
  selector: 'app-stocks-page',
  standalone: true,
  imports: [CommonModule, FormsModule, StockEchartComponent],
  templateUrl: './stocks-page.component.html',
  styleUrl: './stocks-page.component.scss',
})
export class StocksPageComponent implements AfterViewInit, OnDestroy {
  @ViewChild('stockChart') stockChart?: ElementRef<HTMLDivElement>;

  query = '';
  searchResults: SearchItem[] = [];
  searchOpen = false;
  searching = false;
  loading = true;
  error = '';
  dashboard: any = null;
  workspace: any = null;
  symbol = '';
  activeTab = 'overview';
  tabData: any = null;
  tabLoading = false;
  financialView = 'quarterly_income';
  primaryChartOption: EChartsOption | null = null;
  secondaryChartOption: EChartsOption | null = null;
  tertiaryChartOption: EChartsOption | null = null;
  nexusMetrics: any = null;
  marketHeatmapSummary: any = null;
  ivSpikeSummary: any = null;

  readonly financialViews = [
    { id: 'quarterly_income', label: 'Quarters' },
    { id: 'income_statement', label: 'Profit & Loss' },
    { id: 'balance_sheet', label: 'Balance Sheet' },
    { id: 'cashflow', label: 'Cash Flow' },
  ];

  private readonly search$ = new Subject<string>();
  private readonly subscriptions = new Subscription();
  private chartWidget?: { remove: () => void };
  private viewReady = false;

  constructor(private readonly route: ActivatedRoute, private readonly router: Router) {
    this.subscriptions.add(
      this.search$.pipe(debounceTime(250), distinctUntilChanged()).subscribe((value) => this.search(value)),
    );
    this.subscriptions.add(
      this.route.paramMap.subscribe((params) => {
        this.symbol = (params.get('symbol') || '').toUpperCase();
        this.activeTab = this.route.snapshot.queryParamMap.get('tab') || 'overview';
        this.searchOpen = false;
        setTimeout(() => void (this.symbol ? this.loadWorkspace() : this.loadDashboard()));
      }),
    );
    this.subscriptions.add(
      this.route.queryParamMap.subscribe((params) => {
        if (!this.symbol) return;
        const requested = params.get('tab') || 'overview';
        if (requested !== this.activeTab) {
          this.activeTab = requested;
          void this.loadActiveTab();
        }
      }),
    );
  }

  ngAfterViewInit(): void {
    this.viewReady = true;
    if (this.symbol && this.activeTab === 'chart') void this.renderChart();
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
    this.search$.complete();
    this.chartWidget?.remove();
  }

  onSearchInput(value: string): void {
    this.query = value;
    this.searchOpen = value.trim().length > 0;
    this.search$.next(value.trim());
  }

  selectStock(item: SearchItem): void {
    this.query = '';
    this.searchOpen = false;
    void this.router.navigate(['/stocks', item.symbol]);
  }

  openTab(tab: WorkspaceTab): void {
    if (!tab.available) return;
    this.activeTab = tab.id;
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: tab.id === 'overview' ? {} : { tab: tab.id },
      replaceUrl: true,
    });
    void this.loadActiveTab();
  }

  backToMarket(): void {
    void this.router.navigate(['/stocks']);
  }

  rows(value: unknown): any[] {
    return Array.isArray(value) ? value : [];
  }

  entries(value: unknown): Array<{ key: string; value: unknown }> {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return [];
    return Object.entries(value as Record<string, unknown>)
      .filter(([, item]) => item !== null && item !== undefined && item !== '')
      .map(([key, item]) => ({ key: key.replaceAll('_', ' '), value: item }));
  }

  display(value: unknown): string {
    if (value === null || value === undefined || value === '') return '—';
    if (typeof value === 'number') return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(value);
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
  }

  instrumentLabel(value: unknown): string {
    const raw = String(value || '');
    if (!raw) return '—';
    const parts = raw.split('|').filter(Boolean);
    if (!parts.length) return '—';
    return parts.length > 1 ? `${parts[0]} · ${parts[parts.length - 1]}` : parts[0];
  }

  financialPeriods(): string[] {
    return [...new Set(
      this.rows(this.tabData?.statements)
        .filter((row) => row.statement_type === this.financialView)
        .map((row) => row.fiscal_date as string),
    )].sort().reverse();
  }

  financialViewLabel(): string {
    return this.financialViews.find((view) => view.id === this.financialView)?.label || 'Financials';
  }

  setFinancialView(view: string): void {
    this.financialView = view;
    this.buildTabCharts();
  }

  financialLines(): Array<{ label: string; values: Record<string, number | null> }> {
    const periods = new Set(this.financialPeriods());
    const lines = new Map<string, Record<string, number | null>>();
    for (const row of this.rows(this.tabData?.statements)) {
      if (row.statement_type !== this.financialView || !periods.has(row.fiscal_date)) continue;
      if (!lines.has(row.line_item)) lines.set(row.line_item, {});
      lines.get(row.line_item)![row.fiscal_date] = row.value;
    }
    return [...lines.entries()].map(([label, values]) => ({ label, values }));
  }

  financialValue(value: number | null | undefined, label: string): string {
    if (value === null || value === undefined) return '—';
    const isPerShare = /EPS|Tax Rate/i.test(label);
    const scaled = isPerShare ? value : value / 10_000_000;
    return new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
      notation: Math.abs(scaled) >= 100_000 ? 'compact' : 'standard',
    }).format(scaled);
  }

  validHolders(): any[] {
    return this.rows(this.tabData?.holders).filter((holder) => {
      const name = String(holder.holder_name || '').trim();
      return name.length > 2 && !Number.isFinite(Number(name));
    });
  }

  validInsiderTransactions(): any[] {
    return this.rows(this.tabData?.insider_transactions).filter(
      (row) => row.insider_name && (row.shares || row.price || row.transaction_type),
    );
  }

  private async fetchJson(path: string): Promise<any> {
    const response = await fetch(`${environment.apiUrl}${path}`);
    if (!response.ok) throw new Error(response.status === 404 ? 'Stock data was not found.' : `Request failed (${response.status}).`);
    return response.json();
  }

  private async search(value: string): Promise<void> {
    if (!value) {
      this.searchResults = [];
      return;
    }
    this.searching = true;
    try {
      const result = await this.fetchJson(`/api/v1/stocks/search?query=${encodeURIComponent(value)}&limit=12`);
      this.searchResults = result.results || [];
    } catch {
      this.searchResults = [];
    } finally {
      this.searching = false;
    }
  }

  private async loadDashboard(): Promise<void> {
    this.loading = true;
    this.error = '';
    this.workspace = null;
    this.marketHeatmapSummary = null;
    this.ivSpikeSummary = null;
    this.chartWidget?.remove();
    try {
      this.dashboard = await this.fetchJson('/api/v1/stocks/dashboard');
      this.buildDashboardChart();
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Unable to load the stock dashboard.';
    } finally {
      this.loading = false;
    }
  }

  private async loadWorkspace(): Promise<void> {
    this.loading = true;
    this.error = '';
    this.dashboard = null;
    this.tabData = null;
    this.marketHeatmapSummary = null;
    this.ivSpikeSummary = null;
    this.chartWidget?.remove();
    try {
      this.workspace = await this.fetchJson(`/api/v1/stocks/${encodeURIComponent(this.symbol)}/workspace`);
      const tab = this.workspace.tabs?.find((item: WorkspaceTab) => item.id === this.activeTab);
      if (!tab?.available) this.activeTab = 'overview';
      await this.loadActiveTab();
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Unable to load the stock workspace.';
    } finally {
      this.loading = false;
    }
  }

  private async loadActiveTab(): Promise<void> {
    if (!this.symbol || !this.workspace) return;
    this.chartWidget?.remove();
    this.chartWidget = undefined;
    if (this.activeTab === 'chart') {
      this.tabData = null;
      setTimeout(() => void this.renderChart());
      return;
    }
    this.tabLoading = true;
    try {
      this.tabData = await this.fetchJson(
        `/api/v1/stocks/${encodeURIComponent(this.symbol)}/tabs/${encodeURIComponent(this.activeTab)}`,
      );
      this.buildTabCharts();
    } catch (error) {
      this.tabData = { status: 'missing', reason: error instanceof Error ? error.message : 'Tab data is unavailable.' };
      this.primaryChartOption = null;
      this.secondaryChartOption = null;
    } finally {
      this.tabLoading = false;
    }
  }

  private chartBase(): EChartsOption {
    return {
      animationDuration: 350,
      color: ['#006DFF', '#0F9F6E', '#F59E0B', '#64748B', '#DC2626'],
      textStyle: { fontFamily: 'inherit', color: '#64748B' },
      tooltip: {
        trigger: 'axis',
        valueFormatter: (value) => typeof value === 'number' ? value.toFixed(2) : String(value ?? '—'),
      },
      grid: { left: 54, right: 18, top: 30, bottom: 45, containLabel: true },
    };
  }

  private buildDashboardChart(): void {
    const gainers = this.rows(this.dashboard?.top_gainers).slice(0, 8);
    const losers = this.rows(this.dashboard?.top_losers).slice(0, 8);
    const combined = [...losers.slice().reverse(), ...gainers];
    this.primaryChartOption = {
      ...this.chartBase(),
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: (value) => `${Number(value).toFixed(2)}%` },
      xAxis: { type: 'value', axisLabel: { formatter: '{value}%' }, splitLine: { lineStyle: { color: '#EEF2F7' } } },
      yAxis: { type: 'category', data: combined.map((row) => row.symbol), axisTick: { show: false } },
      series: [{
        type: 'bar',
        data: combined.map((row) => ({
          value: Number(row.change_pct),
          itemStyle: { color: Number(row.change_pct) >= 0 ? '#0F9F6E' : '#DC2626' },
        })),
        barMaxWidth: 14,
      }],
    };
    const sectors = this.rows(this.dashboard?.sector_performance);
    this.secondaryChartOption = {
      ...this.chartBase(),
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: (value) => `${Number(value).toFixed(2)}%` },
      xAxis: { type: 'value', axisLabel: { formatter: '{value}%' }, splitLine: { lineStyle: { color: '#EEF2F7' } } },
      yAxis: { type: 'category', data: sectors.map((row) => row.index_name.replace(/^NIFTY /, '')).reverse(), axisLabel: { width: 130, overflow: 'truncate' } },
      series: [{
        type: 'bar',
        data: sectors.map((row) => ({
          value: Number(row.percent_change),
          itemStyle: { color: Number(row.percent_change) >= 0 ? '#0F9F6E' : '#DC2626' },
        })).reverse(),
        barMaxWidth: 13,
      }],
    };
    const heatmapRows = this.rows(this.dashboard?.market_heatmap);
    const grouped = new Map<string, any[]>();
    for (const row of heatmapRows) {
      const sector = row.sector || 'Unclassified';
      if (!grouped.has(sector)) grouped.set(sector, []);
      grouped.get(sector)!.push({
        name: row.symbol,
        value: Math.max(Number(row.market_cap_cr) || 1, 1),
        change: Number(row.change_pct),
        company: row.company_name,
        itemStyle: { color: Number(row.change_pct) >= 0 ? '#0F9F6E' : '#DC2626' },
      });
    }
    this.marketHeatmapSummary = this.computeMarketHeatmapSummary(heatmapRows);
    this.ivSpikeSummary = this.computeIvSpikeSummary(this.rows(this.dashboard?.iv_spikes));
    this.tertiaryChartOption = {
      tooltip: {
        formatter: (params: any) => params.data?.children
          ? `${params.name}<br>${params.data.children.length} stocks`
          : `${params.data?.company || params.name}<br>${Number(params.data?.change).toFixed(2)}%<br>₹${Number(params.value).toFixed(2)} Cr`,
      },
      series: [{
        type: 'treemap',
        roam: false,
        nodeClick: false,
        breadcrumb: { show: false },
        label: {
          show: true,
          formatter: (params: any) => {
            const data = params.data || {};
            if (data.children) return params.name;
            const change = Number(data.change ?? 0);
            return `${params.name}\n${change >= 0 ? '+' : ''}${change.toFixed(2)}%`;
          },
          fontSize: 10,
        },
        upperLabel: { show: true, height: 22, color: '#334155', backgroundColor: '#F8FAFC' },
        itemStyle: { borderColor: '#fff', borderWidth: 2, gapWidth: 2 },
        data: [...grouped.entries()].map(([name, children]) => ({
          name,
          value: children.reduce((sum, child) => sum + child.value, 0),
          children,
        })),
        levels: [
          { itemStyle: { borderColor: '#E2E8F0', borderWidth: 2, gapWidth: 3 } },
          { colorSaturation: [0.25, 0.55], itemStyle: { gapWidth: 1, borderColorSaturation: 0.6 } },
        ],
      }],
    };
  }

  private computeMarketHeatmapSummary(rows: any[]): any {
    const normalized = rows
      .map((row) => ({
        ...row,
        market_cap_cr: Number(row.market_cap_cr) || 0,
        change_pct: Number(row.change_pct),
      }))
      .filter((row) => row.symbol);
    const sectors = new Map<string, { name: string; count: number; marketCapCr: number }>();
    let totalMarketCap = 0;
    let positive = 0;
    let negative = 0;
    let flat = 0;
    for (const row of normalized) {
      totalMarketCap += row.market_cap_cr;
      if (row.change_pct > 0) positive += 1;
      else if (row.change_pct < 0) negative += 1;
      else flat += 1;
      const key = row.sector || 'Unclassified';
      const entry = sectors.get(key) || { name: key, count: 0, marketCapCr: 0 };
      entry.count += 1;
      entry.marketCapCr += row.market_cap_cr;
      sectors.set(key, entry);
    }
    const sortedSectors = [...sectors.values()].sort((a, b) => b.marketCapCr - a.marketCapCr);
    const sortedByCap = normalized.slice().sort((a, b) => b.market_cap_cr - a.market_cap_cr);
    const topGainer = normalized.slice().sort((a, b) => b.change_pct - a.change_pct)[0] || null;
    const topLoser = normalized.slice().sort((a, b) => a.change_pct - b.change_pct)[0] || null;
    const top5Share = totalMarketCap ? sortedByCap.slice(0, 5).reduce((sum, row) => sum + row.market_cap_cr, 0) / totalMarketCap : null;
    return {
      total: normalized.length,
      sectors: sectors.size,
      positive,
      negative,
      flat,
      topSector: sortedSectors[0] || null,
      topCap: sortedByCap[0] || null,
      topGainer,
      topLoser,
      top5Share,
    };
  }

  private computeIvSpikeSummary(rows: any[]): any {
    const normalized = rows
      .map((row) => ({
        ...row,
        iv: Number(row.iv),
        previous_iv: Number(row.previous_iv),
        iv_change_pct: Number(row.iv_change_pct),
        price_current: Number(row.price_current),
        price_change_pct: Number(row.price_change_pct),
      }))
      .filter((row) => row.instrument_key);
    const avg = (values: number[]) => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
    const highestIv = normalized.slice().sort((a, b) => b.iv - a.iv)[0] || null;
    const biggestSpike = normalized.slice().sort((a, b) => b.iv_change_pct - a.iv_change_pct)[0] || null;
    const biggestPriceMove = normalized.slice().sort((a, b) => Math.abs(b.price_change_pct) - Math.abs(a.price_change_pct))[0] || null;
    return {
      total: normalized.length,
      positive: normalized.filter((row) => row.iv_change_pct > 0).length,
      negative: normalized.filter((row) => row.iv_change_pct < 0).length,
      avgIv: avg(normalized.map((row) => row.iv).filter(Number.isFinite)),
      avgChange: avg(normalized.map((row) => row.iv_change_pct).filter(Number.isFinite)),
      highestIv,
      biggestSpike,
      biggestPriceMove,
    };
  }

  private buildTabCharts(): void {
    this.primaryChartOption = null;
    this.secondaryChartOption = null;
    this.tertiaryChartOption = null;
    this.nexusMetrics = null;
    if (this.activeTab === 'financials') {
      const periods = this.financialPeriods().slice().reverse();
      const lines = this.financialLines();
      const findLine = (patterns: RegExp[]) => lines.find((line) => patterns.some((pattern) => pattern.test(line.label)));
      const revenue = findLine([/^Total Revenue$/i, /^Operating Revenue$/i]);
      const profit = findLine([/^Net Income$/i, /^Net Income Common Stockholders$/i]);
      const eps = findLine([/^Basic EPS$/i, /^Diluted EPS$/i]);
      const crores = (value: number | null | undefined) => value == null ? null : value / 10_000_000;
      this.primaryChartOption = {
        ...this.chartBase(),
        legend: { data: ['Revenue', 'Net income', 'EPS'], bottom: 0 },
        xAxis: { type: 'category', data: periods.map((period) => new Date(period).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' })) },
        yAxis: [{ type: 'value', name: '₹ Cr', splitLine: { lineStyle: { color: '#EEF2F7' } } }, { type: 'value', name: 'EPS' }],
        series: [
          { name: 'Revenue', type: 'bar', data: periods.map((period) => crores(revenue?.values[period])), barMaxWidth: 20 },
          { name: 'Net income', type: 'bar', data: periods.map((period) => crores(profit?.values[period])), barMaxWidth: 20 },
          { name: 'EPS', type: 'line', yAxisIndex: 1, smooth: true, data: periods.map((period) => eps?.values[period] ?? null) },
        ],
      };
    } else if (this.activeTab === 'ownership') {
      const holders = this.validHolders().filter((row) => row.shares).sort((a, b) => b.shares - a.shares).slice(0, 10).reverse();
      this.primaryChartOption = {
        ...this.chartBase(),
        tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: (value) => Number(value).toLocaleString('en-IN', { maximumFractionDigits: 2 }) },
        xAxis: { type: 'value', splitLine: { lineStyle: { color: '#EEF2F7' } } },
        yAxis: { type: 'category', data: holders.map((row) => row.holder_name.length > 28 ? `${row.holder_name.slice(0, 28)}…` : row.holder_name) },
        series: [{ type: 'bar', data: holders.map((row) => row.shares), barMaxWidth: 14 }],
      };
    } else if (this.activeTab === 'fno') {
      const chain = this.rows(this.tabData?.chain);
      const expiry = [...new Set(chain.map((row) => row.expiry))].sort()[0];
      const current = chain.filter((row) => row.expiry === expiry);
      const strikes = [...new Set(current.map((row) => Number(row.strike_price)))].sort((a, b) => a - b);
      const value = (strike: number, type: string, field: string) => current.find((row) => Number(row.strike_price) === strike && row.option_type === type)?.[field] ?? null;
      this.primaryChartOption = {
        ...this.chartBase(),
        legend: { data: ['Call OI', 'Put OI'], bottom: 0 },
        xAxis: { type: 'category', data: strikes, axisLabel: { rotate: 45 } },
        yAxis: { type: 'value', splitLine: { lineStyle: { color: '#EEF2F7' } } },
        series: [
          { name: 'Call OI', type: 'bar', data: strikes.map((strike) => value(strike, 'CE', 'oi')), barMaxWidth: 12 },
          { name: 'Put OI', type: 'bar', data: strikes.map((strike) => value(strike, 'PE', 'oi')), barMaxWidth: 12 },
        ],
      };
      this.secondaryChartOption = {
        ...this.chartBase(),
        legend: { data: ['Call IV', 'Put IV'], bottom: 0 },
        xAxis: { type: 'category', data: strikes, axisLabel: { rotate: 45 } },
        yAxis: { type: 'value', name: 'IV', splitLine: { lineStyle: { color: '#EEF2F7' } } },
        series: [
          { name: 'Call IV', type: 'line', smooth: true, showSymbol: false, data: strikes.map((strike) => value(strike, 'CE', 'iv')) },
          { name: 'Put IV', type: 'line', smooth: true, showSymbol: false, data: strikes.map((strike) => value(strike, 'PE', 'iv')) },
        ],
      };
    } else if (this.activeTab === 'deals') {
      const shortRows = this.rows(this.tabData?.short_selling).slice().reverse();
      this.primaryChartOption = {
        ...this.chartBase(),
        xAxis: { type: 'category', data: shortRows.map((row) => row.trade_date), axisLabel: { rotate: 35 } },
        yAxis: { type: 'value', splitLine: { lineStyle: { color: '#EEF2F7' } } },
        series: [{ name: 'Short quantity', type: 'bar', data: shortRows.map((row) => row.quantity), barMaxWidth: 18 }],
      };
    } else if (this.activeTab === 'peers') {
      const peers = this.rows(this.tabData?.peers);
      this.primaryChartOption = {
        ...this.chartBase(),
        tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: (value) => `${Number(value).toFixed(2)}%` },
        xAxis: { type: 'value', axisLabel: { formatter: '{value}%' }, splitLine: { lineStyle: { color: '#EEF2F7' } } },
        yAxis: { type: 'category', data: peers.map((row) => row.symbol).reverse() },
        series: [{ name: '1Y return', type: 'bar', data: peers.map((row) => ({ value: row.return_1y, itemStyle: { color: row.is_selected ? '#006DFF' : '#94A3B8' } })).reverse(), barMaxWidth: 14 }],
      };
      this.secondaryChartOption = {
        ...this.chartBase(),
        tooltip: { trigger: 'item', formatter: (params: any) => `${params.name}<br>Return: ${Number(params.value[1]).toFixed(2)}%<br>Volatility: ${Number(params.value[0]).toFixed(2)}%` },
        xAxis: { type: 'value', name: '1Y volatility %', splitLine: { lineStyle: { color: '#EEF2F7' } } },
        yAxis: { type: 'value', name: '1Y return %', splitLine: { lineStyle: { color: '#EEF2F7' } } },
        series: [{
          type: 'scatter',
          data: peers.filter((row) => row.volatility_1y != null && row.return_1y != null).map((row) => ({
            name: row.symbol,
            value: [row.volatility_1y, row.return_1y, row.market_cap_cr],
            symbolSize: Math.max(9, Math.min(30, Math.sqrt(Number(row.market_cap_cr || 0)) / 25)),
            itemStyle: { color: row.is_selected ? '#006DFF' : '#94A3B8' },
          })),
        }],
      };
    } else if (this.activeTab === 'nexus-risk') {
      const signals = this.rows(this.tabData?.signals)
        .slice()
        .sort((a, b) => new Date(a.event_time).getTime() - new Date(b.event_time).getTime());
      const familyCounts = this.countBy(signals, 'signal_family');
      const severityCounts = this.countBy(signals, 'severity');
      const scores = signals.map((signal) => Number(signal.anomaly_score)).filter(Number.isFinite);
      this.nexusMetrics = {
        total: signals.length,
        alerts: signals.filter((signal) => String(signal.severity).toLowerCase() === 'alert').length,
        average: scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : null,
        peak: scores.length ? Math.max(...scores) : null,
        latest: signals.length ? signals[signals.length - 1] : null,
        qualityOk: signals.filter((signal) => signal.data_quality?.status === 'ok').length,
      };
      this.primaryChartOption = {
        ...this.chartBase(),
        tooltip: {
          trigger: 'axis',
          formatter: (params: any) => {
            const point = Array.isArray(params) ? params[0] : params;
            const signal = signals[point.dataIndex];
            return `${new Date(signal.event_time).toLocaleString('en-IN')}<br><strong>${signal.title}</strong><br>Anomaly: ${Number(signal.anomaly_score).toFixed(2)}<br>Confidence: ${(Number(signal.confidence) * 100).toFixed(2)}%`;
          },
        },
        xAxis: {
          type: 'category',
          data: signals.map((signal) => new Date(signal.event_time).toLocaleTimeString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })),
          axisLabel: { rotate: 30 },
        },
        yAxis: { type: 'value', name: 'Anomaly', min: 0, max: 100, splitLine: { lineStyle: { color: '#EEF2F7' } } },
        series: [{
          name: 'Anomaly score',
          type: 'line',
          smooth: true,
          symbolSize: 9,
          areaStyle: { opacity: 0.08 },
          markLine: { silent: true, data: [{ yAxis: 60, name: 'Elevated' }], lineStyle: { type: 'dashed', color: '#F59E0B' } },
          data: signals.map((signal) => ({
            value: Number(signal.anomaly_score),
            itemStyle: { color: String(signal.severity).toLowerCase() === 'alert' ? '#DC2626' : '#F59E0B' },
          })),
        }],
      };
      this.secondaryChartOption = this.donutOption(familyCounts, 'Signal families');
      this.tertiaryChartOption = this.donutOption(severityCounts, 'Severity');
    }
  }

  private countBy(rows: any[], field: string): Array<{ name: string; value: number }> {
    const counts = new Map<string, number>();
    for (const row of rows) {
      const label = String(row[field] || 'Unknown').replaceAll('_', ' ');
      counts.set(label, (counts.get(label) || 0) + 1);
    }
    return [...counts.entries()].map(([name, value]) => ({ name, value }));
  }

  private donutOption(data: Array<{ name: string; value: number }>, title: string): EChartsOption {
    return {
      ...this.chartBase(),
      title: { text: title, left: 'center', top: '43%', textStyle: { fontSize: 12, fontWeight: 600, color: '#334155' } },
      tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
      legend: { bottom: 0, type: 'scroll' },
      series: [{
        type: 'pie',
        radius: ['52%', '72%'],
        center: ['50%', '45%'],
        avoidLabelOverlap: true,
        label: { show: false },
        emphasis: { label: { show: true, formatter: '{b}\n{c}', fontSize: 11 } },
        data,
      }],
    };
  }

  private async renderChart(): Promise<void> {
    if (!this.viewReady || this.activeTab !== 'chart') return;
    await new Promise<void>((resolve) => setTimeout(resolve));
    const container = this.stockChart?.nativeElement;
    if (!container) return;
    try {
      await this.loadChartLibrary();
      if (!window.TradingView) throw new Error('TradingView Advanced Charts did not initialize.');
      this.chartWidget = new window.TradingView.widget({
        container,
        library_path: '/charting_library/',
        datafeed: new NseStockDatafeed(),
        symbol: `NSE:${this.symbol}`,
        interval: '1D',
        locale: 'en',
        timezone: 'Asia/Kolkata',
        theme: 'light',
        autosize: true,
        client_id: 'arinedge.com',
        user_id: 'stock_workspace_user',
        enabled_features: ['header_in_fullscreen_mode'],
        disabled_features: ['use_localstorage_for_settings'],
        favorites: { intervals: ['1D', '1W', '1M'] },
        loading_screen: { backgroundColor: '#ffffff', foregroundColor: '#006dff' },
      });
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Unable to initialize the chart.';
    }
  }

  private loadChartLibrary(): Promise<void> {
    if (window.TradingView) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const existing = document.querySelector<HTMLScriptElement>('script[data-tradingview-library]');
      if (existing) {
        existing.addEventListener('load', () => resolve(), { once: true });
        existing.addEventListener('error', () => reject(new Error('Unable to load chart assets.')), { once: true });
        return;
      }
      const script = document.createElement('script');
      script.src = '/charting_library/charting_library.standalone.js';
      script.async = true;
      script.dataset['tradingviewLibrary'] = 'true';
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Unable to load chart assets.'));
      document.head.appendChild(script);
    });
  }
}
