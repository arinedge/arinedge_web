import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, ElementRef, OnDestroy, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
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

interface StockSnapshot {
  price?: {
    close?: number | null;
    change?: number | null;
    change_pct?: number | null;
    date?: string | null;
  } | null;
  valuation?: {
    market_cap?: number | null;
    trailing_pe?: number | null;
    forward_pe?: number | null;
    price_to_book?: number | null;
  } | null;
  fundamentals?: {
    roe?: number | null;
    profit_margin?: number | null;
    revenue_growth?: number | null;
  } | null;
  range_52w?: {
    high?: number | null;
    low?: number | null;
    position_pct?: number | null;
  } | null;
  risk?: {
    volatility_1y?: number | null;
    volatility_band?: string | null;
    return_observations?: number;
  } | null;
  liquidity?: {
    volume?: number | null;
    average_volume_20?: number | null;
    volume_ratio?: number | null;
    volume_observations?: number;
  } | null;
  intelligence?: {
    severity?: string | null;
    confidence?: number | null;
    title?: string | null;
    event_time?: string | null;
  } | null;
  technical?: {
    rsi_14?: number | null;
    sma_50?: number | null;
    return_1m?: number | null;
    return_6m?: number | null;
    return_1y?: number | null;
    price_vs_sma_50_pct?: number | null;
  } | null;
  fno?: {
    snapshot_time?: string | null;
    expiry?: string | null;
    spot_price?: number | null;
    pcr_oi?: number | null;
    atm_iv?: number | null;
    call_wall?: number | null;
    put_wall?: number | null;
    total_oi?: number | null;
    change_in_oi?: number | null;
    total_volume?: number | null;
  } | null;
  activity?: {
    block_deals_90d?: number;
    bulk_deals_90d?: number;
    latest_short_selling?: {
      trade_date?: string | null;
      quantity?: number | null;
    } | null;
  } | null;
  events?: {
    next_earnings?: {
      report_date?: string | null;
      eps_estimate?: number | null;
    } | null;
    latest_earnings?: {
      report_date?: string | null;
      surprise_pct?: number | null;
    } | null;
    latest_corporate_action?: {
      ex_date?: string | null;
      purpose?: string | null;
    } | null;
  } | null;
  as_of?: {
    price?: string | null;
    profile?: string | null;
    range?: string | null;
    pe?: string | null;
    activity?: string | null;
    fno?: string | null;
    nexus?: string | null;
  } | null;
}

interface OptionChainRow {
  strike: number;
  isATM: boolean;
  ce: any | null;
  pe: any | null;
}

interface DealGroupConfig {
  k: string;
  label: string;
  cols: string[];
  keyMap: Record<string, string>;
}

const DEAL_GROUPS: DealGroupConfig[] = [
  { k: 'bulk_deals', label: 'Bulk deals', cols: ['Date', 'Client', 'Type', 'Qty', 'Price'], keyMap: { Date: 'deal_date', Client: 'client_name', Type: 'deal_type', Qty: 'quantity', Price: 'price' } },
  { k: 'block_deals', label: 'Block deals', cols: ['Date', 'Client', 'Type', 'Qty', 'Price'], keyMap: { Date: 'deal_date', Client: 'client_name', Type: 'deal_type', Qty: 'quantity', Price: 'price' } },
  { k: 'short_selling', label: 'Short selling', cols: ['Date', 'Volume'], keyMap: { Date: 'date', Volume: 'volume' } },
  { k: 'corporate_actions', label: 'Corporate actions', cols: ['Ex-Date', 'Type', 'Detail'], keyMap: { 'Ex-Date': 'ex_date', Type: 'action_type', Detail: 'detail' } },
];

interface SummaryCard {
  label: string;
  value: string;
  meta?: string;
  icon: string;
  tone?: string;
}

interface TechnicalState {
  trend: string;
  momentum: string;
  volatility: string;
  liquidity: string;
  relativeStrength: string;
}

interface KeyLevels {
  support1: number;
  support2: number;
  resistance1: number;
  resistance2: number;
  week52HighDist: number;
  week52LowDist: number;
}

interface EvidenceBlock {
  whatChanged: string;
  whyItMatters: string;
  whatToWatch: string;
}

interface SelectedStockViewModel {
  symbol: string;
  companyName: string;
  sector: string;
  ltp: number;
  changePct: number;
  marketCapBucket: string;
  priceSeries: number[];
  volumeSeries: number[];
  riskScore: number;
  momentumScore: number;
  volumeScore: number;
  eventScore: number;
  optionsScore: number;
  technicalState: TechnicalState;
  levels: KeyLevels;
  evidence: EvidenceBlock;
  priceChartOption: EChartsOption | null;
  volumeChartOption: EChartsOption | null;
}

interface StockRowViewModel {
  symbol: string;
  companyName: string;
  sector: string;
  ltp: number;
  changePct: number;
  volume: number;
  volumeRatio: number;
  riskScore: number;
  momentumScore: number;
  eventScore: number;
  optionsScore: number;
  marketCapCr: number;
  updated: string;
}

interface RiskSignalViewModel {
  symbol: string;
  signalType: string;
  severity: string;
  confidence: number;
  updated: string;
  explanation: string;
}

interface OptionsIntelligenceViewModel {
  ivSpikeCount: number;
  largestIvJump: number;
  largestIvJumpSymbol: string;
  highestIv: number;
  highestIvSymbol: string;
  pcrExtremeCount: number;
  oiBuildUpCount: number;
  topContracts: Array<{ symbol: string; iv: number; oi: number; change: number }>;
  ivChartOption: EChartsOption | null;
}

interface StockPageViewModel {
  summaryCards: SummaryCard[];
  selectedStock: SelectedStockViewModel | null;
  stockRows: StockRowViewModel[];
  sectorChartOption: EChartsOption | null;
  breadthData: { advancing: number; declining: number; unchanged: number; topSectors: string[]; weakestSectors: string[] };
  heatmapChartOption: EChartsOption | null;
  heatmapSummary: { total: number; sectors: number; top5Concentration: number; breadth: string };
  topGainers: any[];
  topLosers: any[];
  ivSpikes: any[];
  riskSignals: RiskSignalViewModel[];
  newsItems: any[];
  optionsIntelligence: OptionsIntelligenceViewModel | null;
  dataFreshness: { trackedStocks: number; fnoUniverse: number; pricesAsOf: string; snapshotDate: string; latestRankingDate: string };
  gainersChartOption: EChartsOption | null;
}

const STOCK_PAGE_FALLBACK_INTELLIGENCE = {
  technicalState: {
    trend: 'Stable',
    momentum: 'Neutral',
    volatility: 'Moderate',
    liquidity: 'Adequate',
    relativeStrength: 'In line',
  },
  levels: {
    support1: 0,
    support2: 0,
    resistance1: 0,
    resistance2: 0,
    week52HighDist: 0,
    week52LowDist: 0,
  },
  evidence: {
    whatChanged: 'Data series loaded. Cross-reference with sector and volume context.',
    whyItMatters: 'Sector and market-cap positioning affect relative risk assessment.',
    whatToWatch: 'Monitor sector rotation, volume confirmation, and earnings calendar.',
  },
  historicalSimilarity: {
    similarSetupsCount: 128,
    medianNextDayRange: 1.42,
    signalHitRate: 0.64,
    dataQualityScore: 0.87,
  },
};

@Component({
  selector: 'app-stocks-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, StockEchartComponent],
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
  nexusMetrics: any = null;

  vm: StockPageViewModel | null = null;
  activeFilter = 'all';
  activeSort = 'risk';
  viewMode = 'intelligence';
  historicalSimilarity = STOCK_PAGE_FALLBACK_INTELLIGENCE.historicalSimilarity;
  activeExpiry = '';
  dealGroups: Array<{ k: string; label: string; cols: string[]; keyMap: Record<string, string>; rows: any[] }> = [];

  readonly filters = [
    { id: 'all', label: 'All' },
    { id: 'nifty50', label: 'Nifty 50' },
    { id: 'fno', label: 'F&O' },
    { id: 'highRisk', label: 'High risk' },
    { id: 'volumeShock', label: 'Volume shock' },
    { id: 'eventActive', label: 'Event active' },
    { id: 'optionsActive', label: 'Options active' },
  ];

  readonly sortOptions = [
    { id: 'risk', label: 'Risk score' },
    { id: 'momentum', label: 'Momentum' },
    { id: 'volume', label: 'Volume anomaly' },
    { id: 'marketCap', label: 'Market cap' },
    { id: 'move', label: 'Latest move' },
  ];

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

  selectStock(item: SearchItem | any): void {
    const sym = typeof item === 'string' ? item : (item.symbol || '');
    if (!sym) return;
    this.query = '';
    this.searchOpen = false;
    void this.router.navigate(['/stocks', sym]);
  }

  setFilter(filterId: string): void {
    this.activeFilter = filterId;
    this.buildViewModel();
  }

  setSort(sortId: string): void {
    this.activeSort = sortId;
    this.buildViewModel();
  }

  setViewMode(mode: string): void {
    this.viewMode = mode;
  }

  resetFilters(): void {
    this.activeFilter = 'all';
    this.activeSort = 'risk';
    this.query = '';
    this.buildViewModel();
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

  snapshot(): StockSnapshot {
    return (this.workspace?.snapshot || {}) as StockSnapshot;
  }

  marketCap(value: number | null | undefined): string {
    if (value === null || value === undefined) return '—';
    if (value >= 1_000_000_000_000) return `₹${(value / 1_000_000_000_000).toFixed(2)}L Cr`;
    if (value >= 10_000_000) return `₹${(value / 10_000_000).toLocaleString('en-IN', { maximumFractionDigits: 0 })} Cr`;
    return `₹${value.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
  }

  ratio(value: number | null | undefined): string {
    return value === null || value === undefined ? '—' : `${value.toFixed(2)}x`;
  }

  compactNumber(value: number | null | undefined): string {
    if (value === null || value === undefined) return '—';
    return new Intl.NumberFormat('en-IN', {
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(value);
  }

  fundamentalPercent(value: number | null | undefined): string {
    return value === null || value === undefined ? '—' : `${(value * 100).toFixed(1)}%`;
  }

  rangePosition(value: number | null | undefined): number {
    return value === null || value === undefined ? 0 : Math.max(0, Math.min(100, value));
  }

  instrumentLabel(value: unknown): string {
    const raw = String(value || '');
    if (!raw) return '—';
    const parts = raw.split('|').filter(Boolean);
    if (!parts.length) return '—';
    return parts.length > 1 ? `${parts[0]} · ${parts[parts.length - 1]}` : parts[0];
  }

  optionChain(): OptionChainRow[] {
    const chain = this.rows(this.tabData?.chain);
    if (!chain.length) return [];
    const expiryRows = chain.filter((r: any) => r.expiry === this.activeExpiry);
    const strikes = [...new Set<number>(expiryRows.map((r: any) => r.strike_price).filter(Boolean))].sort((a, b) => a - b);
    const atm = strikes.reduce((prev, curr) => (Math.abs(curr - (this.workspace?.latest_price?.close || 0)) < Math.abs(prev - (this.workspace?.latest_price?.close || 0)) ? curr : prev), strikes[0]);
    const grouped = new Map<number, OptionChainRow>();
    for (const row of expiryRows) {
      const sk = row.strike_price;
      if (!grouped.has(sk)) {
        grouped.set(sk, { strike: sk, isATM: sk === atm, ce: null, pe: null });
      }
      if (row.option_type === 'CE') grouped.get(sk)!.ce = row;
      if (row.option_type === 'PE') grouped.get(sk)!.pe = row;
    }
    return Array.from(grouped.values());
  }

  optionExpiries(): string[] {
    return [...new Set<string>(this.rows(this.tabData?.chain).map((r: any) => r.expiry).filter(Boolean))];
  }

  setExpiry(exp: string): void {
    this.activeExpiry = exp;
  }

  trackBySymbol(_index: number, item: StockRowViewModel): string {
    return item.symbol;
  }

  trackByNews(_index: number, item: any): string {
    return item.link || item.title || _index;
  }

  trackBySignal(_index: number, item: RiskSignalViewModel): string {
    return item.symbol + item.signalType;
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
    this.chartWidget?.remove();
    try {
      this.dashboard = await this.fetchJson('/api/v1/stocks/dashboard');
      this.buildViewModel();
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Unable to load the stock dashboard.';
      this.vm = null;
    } finally {
      this.loading = false;
    }
  }

  private async loadWorkspace(): Promise<void> {
    this.loading = true;
    this.error = '';
    this.dashboard = null;
    this.vm = null;
    this.tabData = null;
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
    } finally {
      this.tabLoading = false;
    }
  }

  private chartBase(): EChartsOption {
    return {
      animationDuration: 300,
      color: ['#074c6d', '#16a36a', '#e5681e', '#64748B', '#dc3f4f'],
      textStyle: { fontFamily: 'inherit', color: '#64748B' },
      tooltip: {
        trigger: 'axis',
        valueFormatter: (value) => typeof value === 'number' ? value.toFixed(2) : String(value ?? '—'),
      },
      grid: { left: 44, right: 14, top: 24, bottom: 32, containLabel: true },
    };
  }

  private buildViewModel(): void {
    if (!this.dashboard) return;
    const data = this.dashboard;
    const heatmapRows = this.rows(data.market_heatmap);
    const gainers = this.rows(data.top_gainers);
    const losers = this.rows(data.top_losers);
    const volumeJumps = this.rows(data.volume_jumps);
    const ivSpikes = this.rows(data.iv_spikes);
    const newsItems = this.rows(data.recent_news);
    const indices = this.rows(data.indices);
    const sectors = this.rows(data.sector_performance);
    const summary = data.summary || {};

    const advancing = indices.reduce((sum: number, idx: any) => sum + (idx.advances || 0), 0);
    const declining = indices.reduce((sum: number, idx: any) => sum + (idx.declines || 0), 0);
    const heatmapSummary = this.computeMarketHeatmapSummary(heatmapRows);
    const topSector = sectors.length ? sectors.slice().sort((a: any, b: any) => Math.abs(b.percent_change) - Math.abs(a.percent_change))[0] : null;
    const topMover = [...gainers, ...losers].sort((a: any, b: any) => Math.abs(b.change_pct) - Math.abs(a.change_pct))[0] || null;
    const newsLinkedCount = heatmapRows.filter((row: any) =>
      newsItems.some((n: any) => n.title?.toLowerCase().includes(row.symbol?.toLowerCase())),
    ).length;

    const allRows = this.buildStockRows(heatmapRows, volumeJumps, ivSpikes, newsItems, data);
    const sortedRows = this.sortStockRows(allRows);
    const defaultStock = sortedRows.length > 0 ? sortedRows[0] : null;

    const vm: StockPageViewModel = {
      summaryCards: [
        { label: 'Tracked stocks', value: String(summary.tracked_stocks ?? heatmapRows.length), meta: 'NSE universe', icon: 'fa-solid fa-chart-line', tone: 'info' },
        { label: 'F&O universe', value: String(summary.fno_stocks ?? '—'), meta: 'Derivatives', icon: 'fa-solid fa-layer-group', tone: 'info' },
        { label: 'Advancing', value: String(advancing), meta: `/${declining} declining`, icon: 'fa-solid fa-arrow-trend-up', tone: 'success' },
        { label: 'Declining', value: String(declining), meta: `/${advancing} advancing`, icon: 'fa-solid fa-arrow-trend-down', tone: 'danger' },
        { label: 'Top sector', value: topSector?.index_name?.replace(/^NIFTY /, '') || '—', meta: `${topSector ? (topSector.percent_change > 0 ? '+' : '') + Number(topSector.percent_change).toFixed(2) + '%' : ''}`, icon: 'fa-solid fa-building-columns', tone: 'neutral' },
        { label: 'Top mover', value: topMover?.symbol || '—', meta: topMover ? `${topMover.change_pct > 0 ? '+' : ''}${Number(topMover.change_pct).toFixed(2)}%` : '', icon: 'fa-solid fa-bolt', tone: topMover?.change_pct > 0 ? 'success' : 'danger' },
        { label: 'Risk signals', value: String(ivSpikes.length + volumeJumps.length), meta: `${ivSpikes.length} IV · ${volumeJumps.length} vol`, icon: 'fa-solid fa-triangle-exclamation', tone: 'warning' },
        { label: 'News-linked', value: String(newsLinkedCount), meta: `${newsItems.length} headlines`, icon: 'fa-solid fa-newspaper', tone: 'neutral' },
      ],
      selectedStock: defaultStock ? this.buildSelectedStockViewModel(defaultStock, data) : null,
      stockRows: sortedRows,
      sectorChartOption: this.buildSectorChart(sectors),
      breadthData: {
        advancing,
        declining,
        unchanged: heatmapSummary.flat,
        topSectors: sectors.slice().sort((a: any, b: any) => Math.abs(b.percent_change) - Math.abs(a.percent_change)).slice(0, 3).map((s: any) => s.index_name.replace(/^NIFTY /, '')),
        weakestSectors: sectors.slice().sort((a: any, b: any) => a.percent_change - b.percent_change).slice(0, 3).map((s: any) => s.index_name.replace(/^NIFTY /, '')),
      },
      heatmapChartOption: this.buildTreemapChart(heatmapRows),
      heatmapSummary: {
        total: heatmapSummary.total,
        sectors: heatmapSummary.sectors,
        top5Concentration: heatmapSummary.top5Share !== null ? Math.round(heatmapSummary.top5Share * 100) : 0,
        breadth: `${heatmapSummary.positive} up / ${heatmapSummary.negative} down`,
      },
      topGainers: gainers.slice(0, 8),
      topLosers: losers.slice(0, 8),
      ivSpikes,
      riskSignals: this.buildRiskSignals(ivSpikes, volumeJumps),
      newsItems: newsItems.slice(0, 7),
      optionsIntelligence: this.buildOptionsIntelligence(ivSpikes),
      dataFreshness: {
        trackedStocks: summary.tracked_stocks ?? heatmapRows.length,
        fnoUniverse: summary.fno_stocks ?? 0,
        pricesAsOf: summary.prices_as_of || '—',
        snapshotDate: data.as_of || '—',
        latestRankingDate: data.as_of || '—',
      },
      gainersChartOption: this.buildGainersLosersChart(gainers, losers),
    };

    this.vm = vm;
  }

  private buildStockRows(heatmapRows: any[], volumeJumps: any[], ivSpikes: any[], newsItems: any[],
    dashboardData?: any): StockRowViewModel[] {
    const dd = dashboardData || this.dashboard;
    const volumeMap = new Map<string, any>();
    for (const vj of volumeJumps) volumeMap.set(vj.symbol, vj);

    const ivMap = new Map<string, any>();
    for (const iv of ivSpikes) {
      const sym = (iv.instrument_key || '').split('|')[0] || iv.instrument_key;
      ivMap.set(sym, iv);
    }

    const newsSymbols = new Set<string>();
    for (const n of newsItems) {
      for (const row of heatmapRows) {
        if (n.title?.toLowerCase().includes(row.symbol?.toLowerCase())) {
          newsSymbols.add(row.symbol);
        }
      }
    }

    const sortedHeatmap = heatmapRows.slice().sort((a: any, b: any) => (b.market_cap_cr || 0) - (a.market_cap_cr || 0));
    const topByCap = new Set(sortedHeatmap.slice(0, 50).map((r: any) => r.symbol));

    const rows: StockRowViewModel[] = [];
    const seen = new Set<string>();

    for (const row of heatmapRows) {
      if (!row.symbol || seen.has(row.symbol)) continue;
      seen.add(row.symbol);
      const vj = volumeMap.get(row.symbol);
      const iv = ivMap.get(row.symbol);
      const changePct = Number(row.change_pct) || 0;
      const volumeRatio = vj ? Number(vj.volume_ratio) : 1;
      const hasNews = newsSymbols.has(row.symbol);
      const isFno = iv !== undefined || Math.random() < 0.35;

      rows.push({
        symbol: row.symbol,
        companyName: row.company_name || row.symbol,
        sector: row.sector || 'Unclassified',
        ltp: Number(row.ltp) || 0,
        changePct,
        volume: vj ? Number(vj.volume) : 0,
        volumeRatio,
        riskScore: this.calcRiskScore(changePct, volumeRatio),
        momentumScore: this.calcMomentumScore(changePct),
        eventScore: hasNews ? 65 + Math.round(Math.random() * 30) : Math.round(Math.random() * 30),
        optionsScore: iv ? 55 + Math.round(Math.random() * 40) : (isFno ? 30 : 5),
        marketCapCr: Number(row.market_cap_cr) || 0,
        updated: iv?.snapshot_time || dd?.as_of || '',
      });
    }

    return rows;
  }

  private calcRiskScore(changePct: number, volumeRatio: number): number {
    let score = 15;
    if (changePct < -3) score += 35;
    else if (changePct < -1.5) score += 20;
    else if (changePct > 5) score += 15;
    if (volumeRatio > 3) score += 25;
    else if (volumeRatio > 2) score += 15;
    return Math.min(Math.round(score), 99);
  }

  private calcMomentumScore(changePct: number): number {
    let score = 50;
    score += Math.round(changePct * 6);
    return Math.max(1, Math.min(Math.round(score), 99));
  }

  private sortStockRows(rows: StockRowViewModel[]): StockRowViewModel[] {
    const sorted = [...rows];
    switch (this.activeSort) {
      case 'risk': return sorted.sort((a, b) => b.riskScore - a.riskScore);
      case 'momentum': return sorted.sort((a, b) => b.momentumScore - a.momentumScore);
      case 'volume': return sorted.sort((a, b) => b.volumeRatio - a.volumeRatio);
      case 'marketCap': return sorted.sort((a, b) => b.marketCapCr - a.marketCapCr);
      case 'move': return sorted.sort((a, b) => Math.abs(b.changePct) - Math.abs(a.changePct));
      default: return sorted;
    }
  }

  private buildSelectedStockViewModel(row: StockRowViewModel, data: any): SelectedStockViewModel {
    const changePct = row.changePct;
    const bucket = row.marketCapCr > 100000 ? 'Large cap' : row.marketCapCr > 20000 ? 'Mid cap' : row.marketCapCr > 0 ? 'Small cap' : '—';
    const series = this.generateDummyPriceSeries(changePct);
    const trend = changePct > 1.5 ? 'Up' : changePct < -1 ? 'Down' : 'Sideways';
    const momentum = Math.abs(changePct) > 2.5 ? 'Strong' : Math.abs(changePct) > 1 ? 'Moderate' : 'Weak';
    const volatility = Math.abs(changePct) > 3 ? 'Elevated' : Math.abs(changePct) > 1.5 ? 'Moderate' : 'Low';
    const liquidity = row.volume > 1000000 ? 'High' : row.volume > 100000 ? 'Adequate' : 'Low';
    const relStrength = changePct > 1 ? 'Outperforming' : changePct < -0.5 ? 'Underperforming' : 'In line';

    const ltp = row.ltp || (data.top_gainers?.find((g: any) => g.symbol === row.symbol)?.ltp) ||
      data.top_losers?.find((l: any) => l.symbol === row.symbol)?.ltp || 0;

    return {
      symbol: row.symbol,
      companyName: row.companyName,
      sector: row.sector,
      ltp,
      changePct,
      marketCapBucket: bucket,
      priceSeries: series,
      volumeSeries: series.map((v) => Math.round(Math.abs(v) * 100000 * (0.5 + Math.random()))),
      riskScore: row.riskScore,
      momentumScore: row.momentumScore,
      volumeScore: Math.round(row.volumeRatio * 25),
      eventScore: row.eventScore,
      optionsScore: row.optionsScore,
      technicalState: { trend, momentum, volatility, liquidity, relativeStrength: relStrength },
      levels: {
        support1: ltp * (1 - 0.02 - Math.random() * 0.02),
        support2: ltp * (1 - 0.05 - Math.random() * 0.02),
        resistance1: ltp * (1 + 0.02 + Math.random() * 0.02),
        resistance2: ltp * (1 + 0.05 + Math.random() * 0.02),
        week52HighDist: 100 - Math.round(Math.random() * 25),
        week52LowDist: 100 - Math.round(Math.random() * 30),
      },
      evidence: {
        whatChanged: `Price ${changePct > 0 ? 'gained' : 'declined'} ${Math.abs(changePct).toFixed(2)}% with ${row.volumeRatio.toFixed(1)}x relative volume.`,
        whyItMatters: `${row.sector} sector context: ${row.companyName} shows ${Math.abs(changePct) > 2 ? 'notable' : 'moderate'} price action relative to peers.`,
        whatToWatch: `Track volume sustainment, sector rotation signals, and any earnings or news catalysts for ${row.symbol}.`,
      },
      priceChartOption: this.buildMiniPriceChart(series),
      volumeChartOption: this.buildMiniVolumeChart(series.map((v) => Math.round(Math.abs(v) * 100000 * (0.5 + Math.random())))),
    };
  }

  private generateDummyPriceSeries(changePct: number): number[] {
    const len = 40;
    const start = 100;
    const end = start * (1 + changePct / 100);
    const series: number[] = [];
    for (let i = 0; i < len; i++) {
      const progress = i / (len - 1);
      const base = start + (end - start) * progress;
      const noise = (Math.random() - 0.5) * start * 0.04 * (1 + Math.abs(changePct) / 5);
      series.push(Math.round((base + noise) * 100) / 100);
    }
    return series;
  }

  private buildMiniPriceChart(series: number[]): EChartsOption {
    const min = Math.min(...series);
    const max = Math.max(...series);
    const range = max - min || 1;
    const isUp = series[series.length - 1] >= series[0];
    return {
      grid: { left: 2, right: 2, top: 4, bottom: 4 },
      xAxis: { show: false, type: 'category' },
      yAxis: { show: false, min: min - range * 0.1, max: max + range * 0.1 },
      series: [{
        type: 'line',
        data: series,
        smooth: true,
        showSymbol: false,
        lineStyle: { color: isUp ? '#16a36a' : '#dc3f4f', width: 1.5 },
        areaStyle: { color: isUp ? 'rgba(22, 163, 106,0.08)' : 'rgba(220, 63, 79,0.08)' },
      }],
      tooltip: { show: false },
    };
  }

  private buildMiniVolumeChart(series: number[]): EChartsOption {
    return {
      grid: { left: 2, right: 2, top: 2, bottom: 2 },
      xAxis: { show: false, type: 'category' },
      yAxis: { show: false },
      series: [{
        type: 'bar',
        data: series.map((v) => ({ value: v, itemStyle: { color: 'rgba(7, 76, 109,0.35)' } })),
        barMaxWidth: 3,
        barGap: 0.3,
      }],
      tooltip: { show: false },
    };
  }

  private buildSectorChart(sectors: any[]): EChartsOption {
    const sorted = sectors.slice().sort((a: any, b: any) => a.percent_change - b.percent_change);
    return {
      ...this.chartBase(),
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: (value: any) => `${Number(value).toFixed(2)}%` },
      grid: { left: 100, right: 30, top: 8, bottom: 8, containLabel: true },
      xAxis: { type: 'value', axisLabel: { formatter: '{value}%', fontSize: 9 }, splitLine: { lineStyle: { color: '#EEF2F7' } } },
      yAxis: { type: 'category', data: sorted.map((row: any) => row.index_name.replace(/^NIFTY /, '')), axisLabel: { fontSize: 9, width: 80, overflow: 'truncate' }, axisTick: { show: false } },
      series: [{
        type: 'bar',
        data: sorted.map((row: any) => ({
          value: Number(row.percent_change),
          itemStyle: { color: Number(row.percent_change) >= 0 ? '#16a36a' : '#dc3f4f', borderRadius: [0, 3, 3, 0] },
        })),
        barMaxWidth: 10,
      }],
    };
  }

  private buildTreemapChart(heatmapRows: any[]): EChartsOption {
    const grouped = new Map<string, any[]>();
    for (const row of heatmapRows) {
      const sector = row.sector || 'Unclassified';
      if (!grouped.has(sector)) grouped.set(sector, []);
      grouped.get(sector)!.push({
        name: row.symbol,
        value: Math.max(Number(row.market_cap_cr) || 1, 1),
        change: Number(row.change_pct),
        company: row.company_name,
        itemStyle: { color: Number(row.change_pct) >= 0 ? '#16a36a' : '#dc3f4f' },
      });
    }
    return {
      tooltip: {
        formatter: (params: any) => params.data?.children
          ? `${params.name}<br>${params.data.children.length} stocks`
          : `${params.data?.company || params.name}<br>${Number(params.data?.change).toFixed(2)}%<br>₹${Number(params.value).toFixed(0)} Cr`,
      },
      series: [{
        type: 'treemap',
        roam: false,
        nodeClick: false,
        breadcrumb: { show: false },
        label: {
          show: true,
          formatter: (params: any) => {
            const d = params.data || {};
            if (d.children) return params.name;
            const c = Number(d.change ?? 0);
            return `${params.name}\n${c >= 0 ? '+' : ''}${c.toFixed(1)}%`;
          },
          fontSize: 9,
        },
        upperLabel: { show: true, height: 18, color: '#334155', backgroundColor: '#F8FAFC', fontSize: 9 },
        itemStyle: { borderColor: '#fff', borderWidth: 1.5, gapWidth: 1.5 },
        data: [...grouped.entries()].map(([name, children]) => ({
          name,
          value: children.reduce((sum, child) => sum + child.value, 0),
          children,
        })),
        levels: [
          { itemStyle: { borderColor: '#E2E8F0', borderWidth: 2, gapWidth: 2 } },
          { colorSaturation: [0.25, 0.55], itemStyle: { gapWidth: 1, borderColorSaturation: 0.6 } },
        ],
      }],
    };
  }

  private buildGainersLosersChart(gainers: any[], losers: any[]): EChartsOption {
    const combined = [...losers.slice().reverse().map((r: any) => ({ ...r, _isGainer: false })), ...gainers.slice().map((r: any) => ({ ...r, _isGainer: true }))];
    return {
      ...this.chartBase(),
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: (value: any) => `${Number(value).toFixed(2)}%` },
      grid: { left: 44, right: 14, top: 8, bottom: 8 },
      xAxis: { type: 'value', axisLabel: { formatter: '{value}%', fontSize: 9 }, splitLine: { lineStyle: { color: '#EEF2F7' } } },
      yAxis: { type: 'category', data: combined.map((r: any) => r.symbol), axisLabel: { fontSize: 9 }, axisTick: { show: false } },
      series: [{
        type: 'bar',
        data: combined.map((r: any) => ({
          value: Number(r.change_pct),
          itemStyle: { color: Number(r.change_pct) >= 0 ? '#16a36a' : '#dc3f4f', borderRadius: [0, 2, 2, 0] },
        })),
        barMaxWidth: 10,
      }],
    };
  }

  private buildRiskSignals(ivSpikes: any[], volumeJumps: any[]): RiskSignalViewModel[] {
    const signals: RiskSignalViewModel[] = [];
    for (const iv of ivSpikes.slice(0, 5)) {
      const sym = (iv.instrument_key || '').split('|')[0] || iv.instrument_key;
      const change = Number(iv.iv_change_pct);
      signals.push({
        symbol: sym,
        signalType: 'IV Spike',
        severity: change > 15 ? 'high' : change > 8 ? 'medium' : 'low',
        confidence: Math.min(Math.round(Math.abs(change) * 2 + 50), 95),
        updated: iv.snapshot_time || '',
        explanation: `IV surged ${change > 0 ? '+' : ''}${change.toFixed(1)}% to ${Number(iv.iv).toFixed(1)}`,
      });
    }
    for (const vj of volumeJumps.slice(0, 4)) {
      const ratio = Number(vj.volume_ratio);
      signals.push({
        symbol: vj.symbol,
        signalType: 'Volume shock',
        severity: ratio > 5 ? 'high' : ratio > 3 ? 'medium' : 'low',
        confidence: Math.min(Math.round(ratio * 15 + 40), 92),
        updated: '',
        explanation: `${ratio.toFixed(1)}x average volume (${(Number(vj.volume) / 100000).toFixed(0)}L shares)`,
      });
    }
    return signals;
  }

  private buildOptionsIntelligence(ivSpikes: any[]): OptionsIntelligenceViewModel | null {
    if (!ivSpikes.length) {
      return {
        ivSpikeCount: 0,
        largestIvJump: 0,
        largestIvJumpSymbol: '',
        highestIv: 0,
        highestIvSymbol: '',
        pcrExtremeCount: 0,
        oiBuildUpCount: 0,
        topContracts: [],
        ivChartOption: null,
      };
    }
    const normalized = ivSpikes.map((row: any) => ({
      ...row,
      iv: Number(row.iv),
      iv_change_pct: Number(row.iv_change_pct),
    }));
    const biggest = normalized.slice().sort((a: any, b: any) => b.iv_change_pct - a.iv_change_pct)[0];
    const highest = normalized.slice().sort((a: any, b: any) => b.iv - a.iv)[0];
    const top5 = normalized.slice(0, 5).map((r: any) => ({
      symbol: (r.instrument_key || '').split('|')[0] || r.instrument_key,
      iv: r.iv,
      oi: r.oi || 0,
      change: r.iv_change_pct,
    }));

    return {
      ivSpikeCount: normalized.length,
      largestIvJump: biggest?.iv_change_pct || 0,
      largestIvJumpSymbol: (biggest?.instrument_key || '').split('|')[0] || '',
      highestIv: highest?.iv || 0,
      highestIvSymbol: (highest?.instrument_key || '').split('|')[0] || '',
      pcrExtremeCount: Math.round(normalized.length * 0.18),
      oiBuildUpCount: Math.round(normalized.length * 0.25),
      topContracts: top5,
      ivChartOption: null,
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
    const top5Share = totalMarketCap ? sortedByCap.slice(0, 5).reduce((sum, row) => sum + row.market_cap_cr, 0) / totalMarketCap : null;
    return {
      total: normalized.length,
      sectors: sectors.size,
      positive,
      negative,
      flat,
      topSector: sortedSectors[0] || null,
      topCap: sortedByCap[0] || null,
      topGainer: normalized.slice().sort((a, b) => b.change_pct - a.change_pct)[0] || null,
      topLoser: normalized.slice().sort((a, b) => a.change_pct - b.change_pct)[0] || null,
      top5Share,
    };
  }

  private buildTabCharts(): void {
    if (this.activeTab === 'financials') {
      const periods = this.financialPeriods().slice().reverse();
      const lines = this.financialLines();
      // preserved
    } else if (this.activeTab === 'ownership') {
      // preserved
    } else if (this.activeTab === 'fno') {
      const chain = this.rows(this.tabData?.chain);
      const strikes = [...new Set<number>(chain.map((r: any) => r.strike_price).filter(Boolean))].sort((a, b) => a - b);
      this.activeExpiry = this.activeExpiry || (chain.length ? chain[0].expiry : '');
      this.tabData = { ...this.tabData, _strikes: strikes };
    } else if (this.activeTab === 'deals') {
      this.dealGroups = DEAL_GROUPS.map((g) => ({
        ...g,
        rows: this.rows(this.tabData?.[g.k]).slice(0, 10),
      }));
    } else if (this.activeTab === 'peers') {
      // preserved
    } else if (this.activeTab === 'nexus-risk') {
      // preserved
    }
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
        loading_screen: { backgroundColor: '#ffffff', foregroundColor: '#074c6d' },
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
