import { ChangeDetectionStrategy, Component, ElementRef, OnDestroy, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, debounceTime, forkJoin, of, takeUntil } from 'rxjs';
import { catchError, finalize } from 'rxjs/operators';
import type { EChartsCoreOption } from 'echarts/core';
import * as echarts from 'echarts';
import { NgxEchartsDirective, provideEchartsCore } from 'ngx-echarts';
import { FnoService } from '../../shared/services/fno.service';
import { FnoExpiry, FnoSymbol, OptionChainResponse, OptionChainRow, OptionContract } from '../../shared/models/fno.types';

type OptionsTab = 'chain' | 'oi' | 'surface' | 'gamma' | 'calendar' | 'flow' | 'walls' | 'risk' | 'strategy';
type ChainDensity = 'compact' | 'detailed' | 'greeks';
type ChainFilter = 'all' | 'nearAtm' | 'highOi' | 'highVolume' | 'ivSpike' | 'wideSpread';
type FreshnessState = 'fresh' | 'delayed' | 'stale' | 'unknown';
type RiskLevel = 'Low' | 'Medium' | 'High' | 'Extreme';
type RegimeLabel = 'Pin' | 'Range' | 'Trend' | 'Squeeze' | 'Break Watch' | 'Unknown';

interface PositioningSummary {
  callWall: number | null;
  putWall: number | null;
  nearestResistance: number | null;
  nearestSupport: number | null;
  totalCallOi: number;
  totalPutOi: number;
  pcr: number;
  maxPain: number | null;
  atmStrike: number | null;
  atmIv: number | null;
  ivSkew: number | null;
  pinRisk: number;
  callWallStrength: number;
  putWallStrength: number;
  breakoutPressure: number;
  oiBalance: 'Balanced' | 'Call-heavy' | 'Put-heavy';
  liquidityWarnings: number;
  wideSpreadCount: number;
  freshness: FreshnessState;
  regime: RegimeLabel;
}

interface MetricTile {
  label: string;
  value: string;
  interpretation: string;
  chip?: string;
  tone?: 'neutral' | 'positive' | 'warning' | 'danger';
}

interface InsightItem {
  label: string;
  value: string;
  note?: string;
  tone?: 'neutral' | 'positive' | 'warning' | 'danger';
}

type RailTone = 'primary' | 'success' | 'danger' | 'warning' | 'neutral';

interface RailMetricTile {
  label: string;
  value: string;
  subtext: string;
  tone: RailTone;
}

interface RailLadderRow {
  label: string;
  value: string;
  strength: number;
  tone: RailTone;
  highlight?: boolean;
}

interface RailStatItem {
  label: string;
  value: string;
}

interface RailCueCard {
  name: string;
  description: string;
  value: string;
  chip: string;
  tone: RailTone;
  progress?: number;
}

interface IntelligenceRailViewModel {
  available: boolean;
  freshnessLabel: string;
  freshnessTone: RailTone;
  summaryLabel: string;
  summaryText: string;
  pinRisk: number;
  miniMetrics: RailMetricTile[];
  ladderRows: RailLadderRow[];
  oiBalanceLabel: string;
  oiBalanceTone: RailTone;
  callOiValue: string;
  putOiValue: string;
  callOiShare: number;
  putOiShare: number;
  lowerStats: RailStatItem[];
  fallbackMessage: string;
}

interface OiMover {
  strike: number;
  side: 'CE' | 'PE';
  oiChange: number;
  volume: number;
  iv: number | null;
  interpretation: string;
}

interface ExpirySnapshot {
  expiry: FnoExpiry;
  response: OptionChainResponse | null;
  rows: OptionChainRow[];
  totalOi: number;
  pcr: number;
  maxPain: number | null;
  atmIv: number | null;
  liquidityScore: number;
}

interface WallLevel {
  strike: number;
  side: 'CE' | 'PE';
  oi: number;
  oiChange: number;
  volume: number;
  distance: number;
  strength: number;
  status: 'Intact' | 'Testing' | 'Broken' | 'Reclaimed';
}

interface StrategyLeg {
  id: string;
  side: 'Buy' | 'Sell';
  optionType: 'CE' | 'PE';
  strike: number;
  expiryTimestamp: number | null;
  premium: number | null;
  lots: number;
}

interface StrategyDefinition {
  id: string;
  name: string;
  category: 'Bullish' | 'Bearish' | 'Neutral' | 'Volatility' | 'Income' | 'Hedge' | 'Advanced';
  costType: 'Debit' | 'Credit' | 'Mixed';
  ivPreference: 'Long IV' | 'Short IV' | 'Neutral IV' | 'Term structure';
  riskShape: 'Defined risk' | 'Unlimited risk' | 'Tail risk' | 'Portfolio hedge';
  dteFit: string;
  bestWhen: string;
  warning: string;
  description: string;
  legs: Array<Omit<StrategyLeg, 'id' | 'expiryTimestamp' | 'premium'>>;
  tags: string[];
}

interface StrategyPoint {
  price: number;
  pnl: number;
}

interface StrategyMetric {
  label: string;
  value: string;
  note: string;
}

interface NetGreeksSummary {
  delta: number | null;
  gamma: number | null;
  theta: number | null;
  vega: number | null;
}

type StrategyShelfTab = 'ready' | 'positions' | 'saved' | 'virtual';
type StrategyChartTab = 'graph' | 'table' | 'greeks' | 'structure';

@Component({
  selector: 'app-options-page',
  standalone: true,
  imports: [CommonModule, FormsModule, DecimalPipe, NgxEchartsDirective],
  templateUrl: './options-page.component.html',
  styleUrl: './options-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [provideEchartsCore({ echarts })],
})
export class OptionsPageComponent implements OnInit, OnDestroy {
  readonly Math = Math;
  private readonly fnoService = inject(FnoService);
  private readonly destroy$ = new Subject<void>();
  private readonly searchInput$ = new Subject<string>();
  private autoCenterScheduled = false;

  @ViewChild('chainScroll') private chainScrollRef?: ElementRef<HTMLDivElement>;

  readonly tabs: Array<{ id: OptionsTab; label: string; icon: string; blurb: string }> = [
    { id: 'chain', label: 'Chain', icon: 'fa-solid fa-table-columns', blurb: 'Strike-by-strike positioning' },
    { id: 'oi', label: 'OI', icon: 'fa-solid fa-chart-column', blurb: 'Open interest intelligence' },
    { id: 'surface', label: 'Surface', icon: 'fa-solid fa-wave-square', blurb: 'IV smile and surface' },
    { id: 'gamma', label: 'Gamma', icon: 'fa-solid fa-arrows-left-right-to-line', blurb: 'Dealer pressure proxies' },
    { id: 'calendar', label: 'Calendar', icon: 'fa-solid fa-calendar-days', blurb: 'Expiry comparison' },
    { id: 'flow', label: 'Flow', icon: 'fa-solid fa-water', blurb: 'Intraday change' },
    { id: 'walls', label: 'Walls', icon: 'fa-solid fa-grip-lines-vertical', blurb: 'Support and resistance ladder' },
    { id: 'risk', label: 'Risk', icon: 'fa-solid fa-shield-halved', blurb: 'Risk observed across scenarios' },
    { id: 'strategy', label: 'Strategy', icon: 'fa-solid fa-flask', blurb: 'Payoff simulation and fit' },
  ];

  readonly chainFilters: Array<{ id: ChainFilter; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'nearAtm', label: 'Near ATM' },
    { id: 'highOi', label: 'High OI' },
    { id: 'highVolume', label: 'High Volume' },
    { id: 'ivSpike', label: 'IV Spike' },
    { id: 'wideSpread', label: 'Wide Spread' },
  ];

  readonly densityModes: Array<{ id: ChainDensity; label: string }> = [
    { id: 'compact', label: 'Compact' },
    { id: 'detailed', label: 'Detailed' },
    { id: 'greeks', label: 'Greeks' },
  ];

  readonly strategyFilters = ['Bullish', 'Bearish', 'Neutral', 'Others'];
  readonly strategyShelfTabs: Array<{ id: StrategyShelfTab; label: string }> = [
    { id: 'ready', label: 'Ready-made' },
    { id: 'positions', label: 'Positions' },
    { id: 'saved', label: 'Saved' },
    { id: 'virtual', label: 'Virtual Trade' },
  ];
  readonly strategyChartTabs: Array<{ id: StrategyChartTab; label: string }> = [
    { id: 'graph', label: 'Graph' },
    { id: 'table', label: 'P&L Table' },
    { id: 'greeks', label: 'Greeks' },
    { id: 'structure', label: 'Strategy Chart' },
  ];

  readonly symbols = signal<FnoSymbol[]>([]);
  readonly expiries = signal<FnoExpiry[]>([]);
  readonly selectedSymbol = signal<FnoSymbol | null>(null);
  readonly selectedExpiry = signal<FnoExpiry | null>(null);
  readonly activeTab = signal<OptionsTab>('chain');
  readonly chainDensity = signal<ChainDensity>('detailed');
  readonly activeChainFilter = signal<ChainFilter>('all');
  readonly chainSearch = signal('');
  readonly chainSearchDraft = signal('');
  readonly chainRows = signal<OptionChainRow[]>([]);
  readonly calendarSnapshots = signal<ExpirySnapshot[]>([]);
  readonly loading = signal(false);
  readonly calendarLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly lastUpdated = signal<Date | null>(null);
  readonly underlyingPrice = signal<number | null>(null);
  readonly selectedStrike = signal<number | null>(null);
  readonly strategySearch = signal('');
  readonly strategyFilter = signal('Bullish');
  readonly selectedTemplateId = signal('iron-condor');
  readonly strategyLegs = signal<StrategyLeg[]>([]);
  readonly showStrategyBuilder = signal(false);
  readonly strategyShelfTab = signal<StrategyShelfTab>('ready');
  readonly strategyChartTab = signal<StrategyChartTab>('graph');
  readonly lotMultiplier = signal(1);

  readonly strategyLibrary = this.buildStrategyLibrary();

  readonly hasGreeks = computed(() =>
    this.chainRows().some((row) => row.call?.delta != null || row.call?.gamma != null || row.put?.delta != null || row.put?.gamma != null),
  );

  readonly hasIv = computed(() =>
    this.chainRows().some((row) => row.call?.iv != null || row.put?.iv != null),
  );

  readonly hasBidAsk = computed(() =>
    this.chainRows().some((row) => row.call?.bid != null || row.put?.bid != null || row.call?.ask != null || row.put?.ask != null),
  );

  readonly hasGammaValues = computed(() =>
    this.chainRows().some((row) => row.call?.gamma != null || row.put?.gamma != null),
  );

  readonly hasVegaValues = computed(() =>
    this.chainRows().some((row) => row.call?.vega != null || row.put?.vega != null),
  );

  readonly strikeInterval = computed(() => {
    const rows = this.chainRows().map((row) => row.strike).sort((a, b) => a - b);
    if (rows.length < 2) return 0;
    let minGap = Number.POSITIVE_INFINITY;
    for (let index = 1; index < rows.length; index += 1) {
      const gap = rows[index] - rows[index - 1];
      if (gap > 0) minGap = Math.min(minGap, gap);
    }
    return Number.isFinite(minGap) ? minGap : 0;
  });

  readonly positioning = computed<PositioningSummary>(() => {
    const chain = this.chainRows();
    const spot = this.underlyingPrice();
    const updatedAt = this.lastUpdated();
    if (!chain.length || spot == null) {
      return {
        callWall: null,
        putWall: null,
        nearestResistance: null,
        nearestSupport: null,
        totalCallOi: 0,
        totalPutOi: 0,
        pcr: 0,
        maxPain: null,
        atmStrike: null,
        atmIv: null,
        ivSkew: null,
        pinRisk: 0,
        callWallStrength: 0,
        putWallStrength: 0,
        breakoutPressure: 0,
        oiBalance: 'Balanced',
        liquidityWarnings: 0,
        wideSpreadCount: 0,
        freshness: 'unknown',
        regime: 'Unknown',
      };
    }

    const callWall = this.getCallWall(chain);
    const putWall = this.getPutWall(chain);
    const totalCallOi = this.getTotalCallOi(chain);
    const totalPutOi = this.getTotalPutOi(chain);
    const pcr = this.getPcrFromOi(chain);
    const maxPain = this.getMaxPain(chain, spot);
    const atmStrike = this.getAtmStrike(spot, chain.map((row) => row.strike));
    const atmIv = this.getAtmIv(chain, atmStrike);
    const ivSkew = this.getIvSkew(chain);
    const nearestResistance = this.getNearestCallWallAboveSpot(chain, spot);
    const nearestSupport = this.getNearestPutWallBelowSpot(chain, spot);
    const pinRisk = this.getPinRisk(spot, maxPain, this.strikeInterval());
    const callWallStrength = callWall != null ? this.getWallStrength(this.findCallOi(chain, callWall), totalCallOi) : 0;
    const putWallStrength = putWall != null ? this.getWallStrength(this.findPutOi(chain, putWall), totalPutOi) : 0;
    const breakoutPressure = this.getBreakoutPressure(chain, spot);
    const oiBalance = this.getOiBalance(chain);
    const wideSpreadCount = chain.reduce((count, row) => {
      const callWide = this.getSpreadPercent(row.call?.bid ?? null, row.call?.ask ?? null, row.call?.last_price ?? null) > 1.6;
      const putWide = this.getSpreadPercent(row.put?.bid ?? null, row.put?.ask ?? null, row.put?.last_price ?? null) > 1.6;
      return count + Number(callWide) + Number(putWide);
    }, 0);
    const liquidityWarnings = chain.reduce((count, row) => {
      const callScore = this.getLiquidityScore(row.call?.bid ?? null, row.call?.ask ?? null, row.call?.volume ?? null, row.call?.oi ?? null);
      const putScore = this.getLiquidityScore(row.put?.bid ?? null, row.put?.ask ?? null, row.put?.volume ?? null, row.put?.oi ?? null);
      return count + Number(callScore < 35) + Number(putScore < 35);
    }, 0);
    const freshness = this.getFreshnessState(updatedAt);
    const wallDistance = this.getNearestWallDistance(spot, nearestResistance, nearestSupport);

    return {
      callWall,
      putWall,
      nearestResistance,
      nearestSupport,
      totalCallOi,
      totalPutOi,
      pcr,
      maxPain,
      atmStrike,
      atmIv,
      ivSkew,
      pinRisk,
      callWallStrength,
      putWallStrength,
      breakoutPressure,
      oiBalance,
      liquidityWarnings,
      wideSpreadCount,
      freshness,
      regime: this.classifyOptionRegime(pcr, null, pinRisk, wallDistance),
    };
  });

  readonly topControlTiles = computed<MetricTile[]>(() => {
    const p = this.positioning();
    const spot = this.underlyingPrice();
    const expiry = this.selectedExpiry();
    const updated = this.lastUpdated();
    return [
      {
        label: 'Spot',
        value: spot != null ? this.formatNumber(spot, 2) : '--',
        interpretation: spot != null && p.maxPain != null
          ? `${this.signedNumber(spot - p.maxPain, 2)} vs max pain`
          : 'Waiting for live chain',
        chip: p.maxPain != null ? `${p.maxPain}` : undefined,
      },
      {
        label: 'PCR',
        value: p.pcr ? p.pcr.toFixed(2) : '--',
        interpretation: this.getPcrRegime(p.pcr),
        chip: p.oiBalance,
      },
      {
        label: 'Max Pain',
        value: p.maxPain != null ? this.formatNumber(p.maxPain, 0) : '--',
        interpretation: p.maxPain != null ? `${this.getDistanceFromMaxPain(spot, p.maxPain)}` : 'Not enough strikes yet',
        chip: 'Pinning zone',
      },
      {
        label: 'ATM',
        value: p.atmStrike != null ? this.formatNumber(p.atmStrike, 0) : '--',
        interpretation: p.atmIv != null ? `ATM IV ${p.atmIv.toFixed(1)}%` : 'IV unavailable',
        chip: p.ivSkew != null ? this.describeSkew(p.ivSkew) : undefined,
      },
      {
        label: 'DTE',
        value: expiry ? `${this.getDte(expiry)}D` : '--',
        interpretation: expiry ? expiry.expiry_date : 'Select expiry',
        chip: expiry?.weekly ? 'Weekly' : 'Monthly/Far',
      },
      {
        label: 'Updated',
        value: updated ? this.formatTime(updated) : '--',
        interpretation: this.describeFreshness(p.freshness),
        chip: p.freshness.toUpperCase(),
      },
      {
        label: 'Regime',
        value: p.regime,
        interpretation: this.describeRegime(p),
        chip: 'Analytics only',
      },
      {
        label: 'Pin Risk',
        value: `${Math.round(p.pinRisk)}%`,
        interpretation: p.pinRisk >= 70 ? 'Spot near OI concentration' : 'Room away from pin cluster',
        chip: this.toRiskLevel(p.pinRisk),
      },
    ];
  });

  readonly helperChips = computed(() => {
    const p = this.positioning();
    const expiry = this.selectedExpiry();
    const chips = [
      `${p.freshness === 'stale' ? 'Stale data' : 'Live chain'}`,
      `${this.isMarketOpen() ? 'Market open' : 'Market closed'}`,
      p.maxPain != null && (this.underlyingPrice() != null) && Math.abs((this.underlyingPrice() as number) - p.maxPain) <= (this.strikeInterval() || 0)
        ? 'Near max pain'
        : 'Away from max pain',
      p.nearestResistance != null ? `Call wall above ${this.formatNumber(p.nearestResistance, 0)}` : 'No call wall yet',
      p.nearestSupport != null ? `Put wall below ${this.formatNumber(p.nearestSupport, 0)}` : 'No put wall yet',
      `${p.oiBalance} PCR`,
    ];
    if (expiry?.weekly) chips.push('Weekly expiry');
    return chips;
  });

  readonly controlDeckSummary = computed(() => {
    const p = this.positioning();
    return [
      { label: 'Spot', value: this.formatNumber(this.underlyingPrice(), 2) },
      { label: 'PCR', value: p.pcr ? p.pcr.toFixed(2) : '—' },
      { label: 'Max Pain', value: this.formatNumber(p.maxPain, 0) },
      { label: 'DTE', value: this.selectedExpiry() ? `${this.getDte(this.selectedExpiry()!)}D` : '—' },
      { label: 'Updated', value: this.lastUpdated() ? this.formatTime(this.lastUpdated()!) : '—' },
    ];
  });

  readonly controlDeckSignals = computed(() => {
    const p = this.positioning();
    return [
      { label: 'Regime', value: p.regime },
      { label: 'Pin', value: `${Math.round(p.pinRisk)}%` },
      { label: 'Call wall', value: this.formatNumber(p.nearestResistance, 0) },
      { label: 'Put wall', value: this.formatNumber(p.nearestSupport, 0) },
    ];
  });

  readonly filteredChainRows = computed(() => {
    const rows = this.chainRows();
    const filter = this.activeChainFilter();
    const query = this.chainSearch().trim();
    const p = this.positioning();
    const atmStrike = p.atmStrike;
    const atmBand = this.strikeInterval() ? this.strikeInterval() * 6 : 0;
    const highOiThreshold = this.percentile(
      rows.flatMap((row) => [row.call?.oi ?? 0, row.put?.oi ?? 0]),
      0.8,
    );
    const highVolumeThreshold = this.percentile(
      rows.flatMap((row) => [row.call?.volume ?? 0, row.put?.volume ?? 0]),
      0.8,
    );
    const ivThreshold = this.percentile(
      rows.flatMap((row) => [row.call?.iv ?? 0, row.put?.iv ?? 0]),
      0.8,
    );

    return rows.filter((row) => {
      if (query && !String(row.strike).includes(query)) return false;
      if (filter === 'nearAtm' && atmStrike != null) return Math.abs(row.strike - atmStrike) <= atmBand;
      if (filter === 'highOi') return (row.call?.oi ?? 0) >= highOiThreshold || (row.put?.oi ?? 0) >= highOiThreshold;
      if (filter === 'highVolume') return (row.call?.volume ?? 0) >= highVolumeThreshold || (row.put?.volume ?? 0) >= highVolumeThreshold;
      if (filter === 'ivSpike') return (row.call?.iv ?? 0) >= ivThreshold || (row.put?.iv ?? 0) >= ivThreshold;
      if (filter === 'wideSpread') {
        return this.getSpreadPercent(row.call?.bid ?? null, row.call?.ask ?? null, row.call?.last_price ?? null) > 1.6
          || this.getSpreadPercent(row.put?.bid ?? null, row.put?.ask ?? null, row.put?.last_price ?? null) > 1.6;
      }
      return true;
    });
  });

  readonly visibleChainRows = computed(() => {
    const rows = this.filteredChainRows();
    if (!rows.length) return rows;
    if (this.activeChainFilter() !== 'all' || this.chainSearch().trim()) return rows;
    const atmStrike = this.positioning().atmStrike;
    if (atmStrike == null) return rows.slice(0, 17);
    const atmIndex = rows.findIndex((row) => row.strike === atmStrike);
    if (atmIndex === -1) return rows.slice(0, 17);
    const windowRadius = 8;
    return rows.slice(Math.max(0, atmIndex - windowRadius), atmIndex + windowRadius + 1);
  });

  readonly maxOi = computed(() => {
    const values = this.chainRows().flatMap((row) => [row.call?.oi ?? 0, row.put?.oi ?? 0]);
    return Math.max(1, ...values);
  });

  readonly showDetailedGreeks = computed(() =>
    this.hasGreeks() && (this.chainDensity() === 'detailed' || this.chainDensity() === 'greeks'),
  );

  readonly showGreekExtras = computed(() =>
    this.chainDensity() === 'greeks' && (this.hasGammaValues() || this.hasVegaValues()),
  );

  readonly intelligenceRail = computed<IntelligenceRailViewModel>(() => {
    const chain = this.chainRows();
    const p = this.positioning();
    const spot = this.underlyingPrice();
    const summary = this.buildStructureSummary(p, spot);
    const totalOi = p.totalCallOi + p.totalPutOi;
    const callOiShare = totalOi > 0 ? (p.totalCallOi / totalOi) * 100 : 0;
    const putOiShare = totalOi > 0 ? (p.totalPutOi / totalOi) * 100 : 0;
    const miniMetrics: RailMetricTile[] = [
      {
        label: 'Call wall',
        value: p.nearestResistance != null ? this.formatNumber(p.nearestResistance, 0) : '—',
        subtext: p.nearestResistance != null ? `${Math.round(p.callWallStrength)} strength` : 'Wall unavailable',
        tone: 'danger',
      },
      {
        label: 'Put wall',
        value: p.nearestSupport != null ? this.formatNumber(p.nearestSupport, 0) : '—',
        subtext: p.nearestSupport != null ? `${Math.round(p.putWallStrength)} strength` : 'Wall unavailable',
        tone: 'success',
      },
      {
        label: 'Max pain',
        value: p.maxPain != null ? this.formatNumber(p.maxPain, 0) : '—',
        subtext: this.getMaxPainDistance(spot, p.maxPain),
        tone: 'warning',
      },
    ];
    const ladderRows: RailLadderRow[] = [
      ...(p.nearestResistance != null ? [{
        label: 'Call wall',
        value: this.formatNumber(p.nearestResistance, 0),
        strength: this.normalizeProgress(p.callWallStrength),
        tone: 'danger' as RailTone,
      }] : []),
      ...(spot != null ? [{
        label: 'Spot',
        value: this.formatNumber(spot, 2),
        strength: 100,
        tone: 'primary' as RailTone,
        highlight: true,
      }] : []),
      ...(p.maxPain != null ? [{
        label: 'Max pain',
        value: this.formatNumber(p.maxPain, 0),
        strength: this.normalizeProgress(Math.max(26, p.pinRisk)),
        tone: 'warning' as RailTone,
      }] : []),
      ...(p.nearestSupport != null ? [{
        label: 'Support',
        value: this.formatNumber(p.nearestSupport, 0),
        strength: this.normalizeProgress(p.putWallStrength),
        tone: 'success' as RailTone,
      }] : []),
    ];

    return {
      available: Boolean(chain.length && spot != null),
      freshnessLabel: this.getFreshnessChipLabel(p.freshness),
      freshnessTone: this.getFreshnessTone(p.freshness),
      summaryLabel: summary.label,
      summaryText: summary.text,
      pinRisk: Math.round(p.pinRisk),
      miniMetrics,
      ladderRows,
      oiBalanceLabel: p.oiBalance,
      oiBalanceTone: this.getOiBalanceTone(p.oiBalance),
      callOiValue: this.formatCompact(p.totalCallOi),
      putOiValue: this.formatCompact(p.totalPutOi),
      callOiShare,
      putOiShare,
      lowerStats: [
        { label: 'PCR', value: p.pcr ? p.pcr.toFixed(2) : '—' },
        { label: 'Resistance', value: p.nearestResistance != null ? this.formatNumber(p.nearestResistance, 0) : '—' },
        { label: 'Support', value: p.nearestSupport != null ? this.formatNumber(p.nearestSupport, 0) : '—' },
        { label: 'Liquidity', value: p.liquidityWarnings ? `${p.liquidityWarnings} warnings` : 'Clean' },
      ],
      fallbackMessage: 'Positioning data unavailable for selected expiry.',
    };
  });

  readonly positioningItems = computed<InsightItem[]>(() => {
    const p = this.positioning();
    const spot = this.underlyingPrice();
    return [
      { label: 'Call wall', value: p.callWall != null ? this.formatNumber(p.callWall, 0) : '--', note: `${Math.round(p.callWallStrength)} strength` },
      { label: 'Put wall', value: p.putWall != null ? this.formatNumber(p.putWall, 0) : '--', note: `${Math.round(p.putWallStrength)} strength` },
      { label: 'ATM', value: p.atmStrike != null ? this.formatNumber(p.atmStrike, 0) : '--', note: p.atmIv != null ? `ATM IV ${p.atmIv.toFixed(1)}%` : 'IV unavailable' },
      { label: 'Max pain', value: p.maxPain != null ? this.formatNumber(p.maxPain, 0) : '--', note: spot != null && p.maxPain != null ? this.getDistanceFromMaxPain(spot, p.maxPain) : 'Not enough data' },
      { label: 'Total call OI', value: this.formatCompact(p.totalCallOi), note: 'Aggregate CE open interest' },
      { label: 'Total put OI', value: this.formatCompact(p.totalPutOi), note: 'Aggregate PE open interest' },
      { label: 'PCR', value: p.pcr ? p.pcr.toFixed(2) : '--', note: this.getPcrRegime(p.pcr) },
      { label: 'OI balance', value: p.oiBalance, note: 'Computed from live OI totals' },
      { label: 'Nearest resistance', value: p.nearestResistance != null ? this.formatNumber(p.nearestResistance, 0) : '--', note: 'Call wall above spot' },
      { label: 'Nearest support', value: p.nearestSupport != null ? this.formatNumber(p.nearestSupport, 0) : '--', note: 'Put wall below spot' },
      { label: 'Pin risk', value: `${Math.round(p.pinRisk)}%`, note: 'Spot vs max pain cluster' },
      { label: 'Liquidity warnings', value: String(p.liquidityWarnings), note: `${p.wideSpreadCount} wide spread contracts` },
    ];
  });

  readonly quantCues = computed<InsightItem[]>(() => {
    const p = this.positioning();
    return [
      { label: 'PCR regime', value: this.getPcrRegime(p.pcr), note: 'OI-based reading' },
      { label: 'Skew', value: p.ivSkew != null ? `${p.ivSkew.toFixed(1)} pts` : '--', note: p.ivSkew != null ? this.describeSkew(p.ivSkew) : 'IV unavailable' },
      { label: 'Breakout pressure', value: `${Math.round(p.breakoutPressure)}%`, note: 'Proxy from walls and OI slope' },
      { label: 'Pinning zone', value: p.pinRisk >= 70 ? 'Active' : 'Loose', note: this.describeRegime(p) },
      { label: 'Support wall', value: `${Math.round(p.putWallStrength)}%`, note: 'Wall strength score' },
      { label: 'Resistance wall', value: `${Math.round(p.callWallStrength)}%`, note: 'Wall strength score' },
      { label: 'Volatility pressure', value: p.atmIv != null ? `${p.atmIv.toFixed(1)}%` : '--', note: 'Current ATM IV' },
      { label: 'Freshness', value: this.describeFreshness(p.freshness), note: 'Snapshot state' },
    ];
  });

  readonly quantCueCards = computed<RailCueCard[]>(() => {
    const p = this.positioning();
    return [
      {
        name: 'PCR regime',
        description: 'OI-based reading',
        value: this.getPcrRegime(p.pcr).replace(' positioning', ''),
        chip: p.pcr ? p.pcr.toFixed(2) : '—',
        tone: this.getOiBalanceTone(p.oiBalance),
      },
      {
        name: 'Skew',
        description: p.ivSkew != null ? this.describeSkew(p.ivSkew) : 'IV unavailable',
        value: p.ivSkew != null ? `${p.ivSkew.toFixed(1)} pts` : '—',
        chip: this.getSkewLabel(p.ivSkew),
        tone: p.ivSkew == null ? 'neutral' : Math.abs(p.ivSkew) > 1.5 ? 'warning' : 'neutral',
      },
      {
        name: 'Breakout pressure',
        description: 'Proxy from walls and OI slope',
        value: `${Math.round(p.breakoutPressure)}%`,
        chip: this.getPressureLabel(p.breakoutPressure),
        tone: p.breakoutPressure >= 65 ? 'danger' : p.breakoutPressure >= 40 ? 'warning' : 'primary',
        progress: this.normalizeProgress(p.breakoutPressure),
      },
      {
        name: 'Pinning zone',
        description: 'Spot near OI concentration',
        value: p.pinRisk >= 70 ? 'Active' : 'Loose',
        chip: `${Math.round(p.pinRisk)}%`,
        tone: p.pinRisk >= 70 ? 'primary' : 'neutral',
        progress: this.normalizeProgress(p.pinRisk),
      },
      {
        name: 'Support wall',
        description: 'Nearest PE support',
        value: p.nearestSupport != null ? this.formatNumber(p.nearestSupport, 0) : '—',
        chip: p.nearestSupport != null ? `${Math.round(p.putWallStrength)}%` : '—',
        tone: 'success',
        progress: p.nearestSupport != null ? this.normalizeProgress(p.putWallStrength) : undefined,
      },
      {
        name: 'Resistance wall',
        description: 'Nearest CE resistance',
        value: p.nearestResistance != null ? this.formatNumber(p.nearestResistance, 0) : '—',
        chip: p.nearestResistance != null ? `${Math.round(p.callWallStrength)}%` : '—',
        tone: 'danger',
        progress: p.nearestResistance != null ? this.normalizeProgress(p.callWallStrength) : undefined,
      },
      {
        name: 'Volatility pressure',
        description: 'Current ATM IV',
        value: p.atmIv != null ? `${p.atmIv.toFixed(1)}%` : '—',
        chip: this.getVolatilityPressure(p.atmIv),
        tone: p.atmIv != null && p.atmIv > 28 ? 'warning' : 'neutral',
      },
      {
        name: 'Freshness',
        description: p.freshness === 'unknown' ? 'Snapshot state unavailable' : 'Snapshot state',
        value: this.describeFreshness(p.freshness),
        chip: this.getFreshnessChipLabel(p.freshness),
        tone: this.getFreshnessTone(p.freshness),
      },
    ];
  });

  readonly quantCueNote = computed(() => this.buildStructureNote(this.positioning(), this.underlyingPrice()));

  readonly oiSummaryItems = computed(() => {
    const p = this.positioning();
    const highestCallOi = this.getMaxOiStrike(this.chainRows(), 'CE');
    const highestPutOi = this.getMaxOiStrike(this.chainRows(), 'PE');
    const highestCallAddition = this.getTopOiChange(this.chainRows(), 'CE');
    const highestPutAddition = this.getTopOiChange(this.chainRows(), 'PE');
    return [
      { label: 'Highest Call OI', value: highestCallOi ? `${this.formatNumber(highestCallOi.strike, 0)} · ${this.formatCompact(highestCallOi.value)}` : '—' },
      { label: 'Highest Put OI', value: highestPutOi ? `${this.formatNumber(highestPutOi.strike, 0)} · ${this.formatCompact(highestPutOi.value)}` : '—' },
      { label: 'Call OI Add', value: highestCallAddition ? `${this.formatNumber(highestCallAddition.strike, 0)} · ${this.signedCompact(highestCallAddition.value)}` : '—' },
      { label: 'Put OI Add', value: highestPutAddition ? `${this.formatNumber(highestPutAddition.strike, 0)} · ${this.signedCompact(highestPutAddition.value)}` : '—' },
      { label: 'Max Pain', value: this.formatNumber(p.maxPain, 0) },
      { label: 'PCR', value: p.pcr ? p.pcr.toFixed(2) : '—' },
    ];
  });

  readonly oiConcentrationCards = computed<MetricTile[]>(() => {
    const chain = this.chainRows();
    const highestCallOi = this.getMaxOiStrike(chain, 'CE');
    const highestPutOi = this.getMaxOiStrike(chain, 'PE');
    const highestCallAddition = this.getTopOiChange(chain, 'CE');
    const highestPutAddition = this.getTopOiChange(chain, 'PE');
    const highestVolume = this.getMaxVolumeStrike(chain);
    const p = this.positioning();
    return [
      { label: 'Highest call OI', value: highestCallOi ? this.formatNumber(highestCallOi.strike, 0) : '--', interpretation: highestCallOi ? this.formatCompact(highestCallOi.value) : 'No call OI', chip: 'CALL WALL' },
      { label: 'Highest put OI', value: highestPutOi ? this.formatNumber(highestPutOi.strike, 0) : '--', interpretation: highestPutOi ? this.formatCompact(highestPutOi.value) : 'No put OI', chip: 'PUT WALL' },
      { label: 'Call OI addition', value: highestCallAddition ? this.formatNumber(highestCallAddition.strike, 0) : '--', interpretation: highestCallAddition ? this.signedCompact(highestCallAddition.value) : 'No OI change', chip: 'CE' },
      { label: 'Put OI addition', value: highestPutAddition ? this.formatNumber(highestPutAddition.strike, 0) : '--', interpretation: highestPutAddition ? this.signedCompact(highestPutAddition.value) : 'No OI change', chip: 'PE' },
      { label: 'Highest volume', value: highestVolume ? this.formatNumber(highestVolume.strike, 0) : '--', interpretation: highestVolume ? `${highestVolume.side} ${this.formatCompact(highestVolume.value)}` : 'No volume', chip: 'FLOW' },
      { label: 'ATM OI balance', value: p.oiBalance, interpretation: p.atmStrike != null ? `ATM ${this.formatNumber(p.atmStrike, 0)}` : 'ATM unavailable', chip: 'ATM' },
      { label: 'Max pain', value: p.maxPain != null ? this.formatNumber(p.maxPain, 0) : '--', interpretation: p.maxPain != null ? this.describeRegime(p) : 'Unavailable', chip: 'PIN' },
      { label: 'Pin risk', value: `${Math.round(p.pinRisk)}%`, interpretation: 'Spot vs max pain and wall cluster', chip: this.toRiskLevel(p.pinRisk) },
    ];
  });

  readonly topOiMovers = computed<OiMover[]>(() => {
    const movers: OiMover[] = [];
    for (const row of this.chainRows()) {
      if (row.call?.oi_change != null) {
        movers.push({
          strike: row.strike,
          side: 'CE',
          oiChange: row.call.oi_change,
          volume: row.call.volume ?? 0,
          iv: row.call.iv,
          interpretation: this.classifyBuildUp(row.call.oi_change, row.call.change ?? null),
        });
      }
      if (row.put?.oi_change != null) {
        movers.push({
          strike: row.strike,
          side: 'PE',
          oiChange: row.put.oi_change,
          volume: row.put.volume ?? 0,
          iv: row.put.iv,
          interpretation: this.classifyBuildUp(row.put.oi_change, row.put.change ?? null),
        });
      }
    }
    return movers.sort((left, right) => Math.abs(right.oiChange) - Math.abs(left.oiChange)).slice(0, 12);
  });

  readonly smileSeries = computed(() => {
    return this.chainRows()
      .map((row) => ({ strike: row.strike, callIv: row.call?.iv ?? null, putIv: row.put?.iv ?? null, atm: row.isATM }))
      .filter((row) => row.callIv != null || row.putIv != null);
  });

  readonly gammaSeries = computed(() => {
    const rows = this.filteredChainRows().slice(0, 18);
    const exposures = this.getGammaExposure(rows) ?? [];
    const maxAbs = Math.max(1, ...exposures.map((value) => Math.abs(value)));
    return rows.map((row, index) => ({ strike: row.strike, value: exposures[index] ?? 0, maxAbs }));
  });

  readonly deltaSeries = computed(() => {
    const rows = this.filteredChainRows().slice(0, 18);
    const exposures = this.getDeltaExposure(rows) ?? [];
    return rows.map((row, index) => ({ strike: row.strike, value: exposures[index] ?? 0 }));
  });

  readonly calendarView = computed(() => {
    const snapshots = this.calendarSnapshots();
    const selected = this.selectedExpiry();
    return snapshots.map((snapshot, index) => ({
      ...snapshot,
      badge: index === 0 ? 'Active' : snapshot.expiry.weekly ? 'Next' : index === 1 ? 'Monthly' : 'Far month',
      isSelected: selected?.id === snapshot.expiry.id,
    }));
  });

  readonly wallLevels = computed<WallLevel[]>(() => {
    const chain = this.chainRows();
    const spot = this.underlyingPrice();
    if (!chain.length || spot == null) return [];
    const totalCallOi = this.getTotalCallOi(chain);
    const totalPutOi = this.getTotalPutOi(chain);
    const levels: WallLevel[] = [];
    for (const row of chain) {
      if ((row.call?.oi ?? 0) > 0) {
        levels.push({
          strike: row.strike,
          side: 'CE',
          oi: row.call?.oi ?? 0,
          oiChange: row.call?.oi_change ?? 0,
          volume: row.call?.volume ?? 0,
          distance: row.strike - spot,
          strength: this.computeWallStrengthScore(row.call?.oi ?? 0, row.call?.oi_change ?? 0, row.call?.volume ?? 0, spot, row.strike, totalCallOi, row.call),
          status: this.getWallStatus(spot, row.strike, 'CE'),
        });
      }
      if ((row.put?.oi ?? 0) > 0) {
        levels.push({
          strike: row.strike,
          side: 'PE',
          oi: row.put?.oi ?? 0,
          oiChange: row.put?.oi_change ?? 0,
          volume: row.put?.volume ?? 0,
          distance: row.strike - spot,
          strength: this.computeWallStrengthScore(row.put?.oi ?? 0, row.put?.oi_change ?? 0, row.put?.volume ?? 0, spot, row.strike, totalPutOi, row.put),
          status: this.getWallStatus(spot, row.strike, 'PE'),
        });
      }
    }
    return levels.sort((left, right) => Math.abs(left.distance) - Math.abs(right.distance)).slice(0, 14);
  });

  readonly supportWalls = computed(() =>
    this.wallLevels().filter((level) => level.side === 'PE' && level.distance <= 0).sort((a, b) => b.strike - a.strike).slice(0, 6),
  );

  readonly resistanceWalls = computed(() =>
    this.wallLevels().filter((level) => level.side === 'CE' && level.distance >= 0).sort((a, b) => a.strike - b.strike).slice(0, 6),
  );

  readonly riskCards = computed(() => {
    const p = this.positioning();
    const expiry = this.selectedExpiry();
    const dte = expiry ? this.getDte(expiry) : 0;
    const liquidityRisk = Math.min(100, p.liquidityWarnings * 8 + p.wideSpreadCount * 4);
    const ivShockRisk = this.hasIv() && p.atmIv != null ? Math.min(100, Math.max(20, p.atmIv * 2.8)) : 30;
    const breakdownRisk = p.nearestSupport != null && this.underlyingPrice() != null
      ? Math.min(100, Math.max(10, 100 - ((this.underlyingPrice() as number) - p.nearestSupport) / Math.max(1, this.strikeInterval() || 1) * 20))
      : 35;
    const squeezeRisk = Math.min(100, (p.breakoutPressure * 0.55) + (100 - p.pinRisk) * 0.35 + Math.abs(p.ivSkew ?? 0));
    const expiryDecayRisk = dte <= 2 ? 88 : dte <= 5 ? 64 : dte <= 15 ? 40 : 18;
    const eventRisk = 25;
    const marginRisk = 45;
    return [
      this.makeRiskCard('Pin Risk', p.pinRisk, 'Spot near max pain and wall cluster', 'Spot, max pain, strike interval', 'Watch whether spot keeps magnetizing to nearby strikes.'),
      this.makeRiskCard('Squeeze Risk', squeezeRisk, 'Walls close to spot with breakout pressure building', 'OI walls, IV skew, breakout pressure', 'Watch call wall breach or put wall reclaim.'),
      this.makeRiskCard('Breakdown Risk', breakdownRisk, 'Support wall distance is shrinking', 'Put walls, spot distance', 'Watch if support wall moves lower or loses OI.'),
      this.makeRiskCard('IV Shock Risk', ivShockRisk, this.hasIv() ? 'ATM IV is elevated versus current structure' : 'Current symbol has partial IV coverage', 'ATM IV, skew', 'Watch IV expansion around expiry and event windows.'),
      this.makeRiskCard('Liquidity Risk', liquidityRisk, `${p.wideSpreadCount} wide spreads and ${p.liquidityWarnings} weak contracts`, 'Bid/ask, volume, OI', 'Watch far OTM strikes and stock-option depth.'),
      this.makeRiskCard('Expiry Decay Risk', expiryDecayRisk, dte <= 5 ? 'Front expiry theta is becoming dominant' : 'Decay is still moderate', 'DTE', 'Watch weekly compression into expiry.'),
      this.makeRiskCard('Event Risk', eventRisk, 'No integrated event feed on this page yet', 'Placeholder only', 'Backend event integration recommended.'),
      this.makeRiskCard('Margin Risk', marginRisk, 'Margin API unavailable in current payload', 'Static placeholder', 'Refresh margin before execution.'),
    ];
  });

  readonly scenarioHeatmap = computed(() => {
    const baseRisk = this.riskCards().reduce((sum, card) => sum + card.scoreValue, 0) / Math.max(1, this.riskCards().length);
    const ivMoves = [-1, 0, 1];
    const spotMoves = [-2, -1, 0, 1, 2];
    return ivMoves.map((ivMove) => ({
      label: ivMove < 0 ? 'IV down' : ivMove > 0 ? 'IV up' : 'IV flat',
      cells: spotMoves.map((spotMove) => {
        const intensity = Math.max(0, Math.min(100, baseRisk + Math.abs(spotMove) * 12 + Math.max(0, ivMove) * 14 - Math.max(0, -ivMove) * 6));
        return {
          label: spotMove === 0 ? 'Spot flat' : `Spot ${spotMove > 0 ? '+' : ''}${spotMove}%`,
          intensity,
          level: this.toRiskLevel(intensity),
        };
      }),
    }));
  });

  readonly selectedStrategyTemplate = computed(() =>
    this.strategyLibrary.find((strategy) => strategy.id === this.selectedTemplateId()) ?? this.strategyLibrary[0],
  );

  readonly filteredStrategyLibrary = computed(() => {
    const filter = this.strategyFilter();
    const query = this.strategySearch().trim().toLowerCase();
    return this.strategyLibrary.filter((strategy) => {
      if (strategy.category === 'Advanced') return false;
      if (filter === 'Bullish' && strategy.category !== 'Bullish') return false;
      if (filter === 'Bearish' && strategy.category !== 'Bearish') return false;
      if (filter === 'Neutral' && strategy.category !== 'Neutral' && strategy.category !== 'Income') return false;
      if (filter === 'Others' && !['Volatility', 'Hedge', 'Advanced'].includes(strategy.category)) return false;
      if (!query) return true;
      const haystack = [strategy.name, strategy.category, strategy.ivPreference, strategy.riskShape, strategy.dteFit, strategy.bestWhen, strategy.tags.join(' ')].join(' ').toLowerCase();
      return haystack.includes(query);
    });
  });

  readonly tradesSelectedText = computed(() => `${this.strategyLegs().length} trades selected`);

  readonly strategyHeaderSummary = computed(() => {
    const symbol = this.selectedSymbol();
    const spot = this.underlyingPrice();
    const primary = symbol?.symbol ?? '—';
    const change = this.chainRows().find((row) => row.isATM)?.call?.change_percent ?? null;
    return {
      symbol: primary,
      spot: this.formatNumber(spot, 2),
      move: change != null ? `${change >= 0 ? '+' : ''}${change.toFixed(1)}%` : '—',
    };
  });

  readonly netPremiumSummary = computed(() => {
    const lotSize = this.selectedSymbol()?.lot_size ?? 1;
    const multiplier = this.lotMultiplier();
    let debit = 0;
    let credit = 0;
    let valid = false;
    for (const leg of this.strategyLegs()) {
      if (leg.premium == null) continue;
      valid = true;
      const total = leg.premium * leg.lots * lotSize * multiplier;
      if (leg.side === 'Buy') debit += total;
      else credit += total;
    }
    return {
      debit: valid ? this.formatCurrency(debit) : 'Net premium unavailable',
      credit: valid ? this.formatCurrency(credit) : 'Net premium unavailable',
      valid,
    };
  });

  readonly strategyMetricsColumns = computed(() => {
    const byLabel = new Map(this.strategyMetrics().map((metric) => [metric.label, metric.value]));
    return [
      [
        { label: 'Max profit', value: byLabel.get('Max profit') ?? '—' },
        { label: 'Max loss', value: byLabel.get('Max loss') ?? '—' },
        { label: 'Risk / Reward', value: byLabel.get('Risk / reward') ?? '—' },
      ],
      [
        { label: 'Breakeven', value: byLabel.get('Breakevens') ?? '—' },
        { label: 'POP', value: '—' },
        { label: 'Projected return', value: byLabel.get('Projected return') ?? '—' },
      ],
      [
        { label: 'Funds needed', value: byLabel.get('Funds needed') ?? '—' },
        { label: 'Margin needed', value: byLabel.get('Margin needed') ?? '—' },
        { label: 'Margin available', value: '—' },
      ],
    ];
  });

  readonly selectedOiContext = computed(() => {
    const strike = this.selectedStrike() ?? this.positioning().atmStrike ?? null;
    const row = this.chainRows().find((item) => item.strike === strike);
    return {
      strike,
      callOi: row?.call?.oi ?? null,
      putOi: row?.put?.oi ?? null,
    };
  });

  readonly strategyStructureItems = computed(() => {
    const metrics = this.strategyMetrics();
    const byLabel = new Map(metrics.map((metric) => [metric.label, metric.value]));
    return [
      { label: 'Strategy', value: this.selectedStrategyTemplate().name },
      { label: 'Breakevens', value: byLabel.get('Breakevens') ?? '—' },
      { label: 'Max profit', value: byLabel.get('Max profit') ?? '—' },
      { label: 'Max loss', value: byLabel.get('Max loss') ?? '—' },
      { label: 'Risk', value: this.selectedStrategyTemplate().warning },
    ];
  });

  readonly payoffChartOptions = computed<EChartsCoreOption>(() => this.buildPayoffChartOptions());

  readonly strategyMetrics = computed<StrategyMetric[]>(() => {
    const payoff = this.strategyPayoff();
    const metrics = this.computeStrategyMetrics(payoff.points);
    const greeks = this.strategyGreeks();
    return [
      { label: 'Max profit', value: metrics.maxProfitFinite ? this.formatCurrency(metrics.maxProfit) : 'Unlimited', note: metrics.maxProfitFinite ? 'At expiry' : 'Open-ended upside' },
      { label: 'Max loss', value: metrics.maxLossFinite ? this.formatCurrency(metrics.maxLoss) : 'Unlimited', note: metrics.maxLossFinite ? 'At expiry' : 'Open-ended loss' },
      { label: 'Breakevens', value: metrics.breakevens.length ? metrics.breakevens.map((value) => `${this.formatNumber(value, 0)}`).join(' / ') : '—', note: 'Expiry breakeven points' },
      { label: 'Risk / reward', value: metrics.riskReward, note: 'Defined from sampled expiry payoff' },
      { label: 'Net premium', value: this.formatCurrency(metrics.netPremium), note: 'Current premium estimate' },
      { label: 'Funds needed', value: '—', note: 'Margin estimate unavailable' },
      { label: 'Projected return', value: metrics.projectedReturn, note: 'Based on defined max loss only' },
      { label: 'Delta', value: greeks.delta, note: 'Summed live contract delta' },
      { label: 'Gamma', value: greeks.gamma, note: 'Summed live contract gamma' },
      { label: 'Theta', value: greeks.theta, note: 'Summed live contract theta' },
      { label: 'Vega', value: greeks.vega, note: 'Summed live contract vega' },
      { label: 'Margin needed', value: '—', note: 'Requires margin API' },
    ];
  });

  readonly strategyIntelligence = computed(() => {
    const template = this.selectedStrategyTemplate();
    const p = this.positioning();
    const expiry = this.selectedExpiry();
    const dte = expiry ? this.getDte(expiry) : 0;
    const liquidity = this.hasBidAsk() ? 100 - Math.min(100, p.wideSpreadCount * 5 + p.liquidityWarnings * 3) : 45;
    const ivRankProxy = p.atmIv ?? 0;
    const score = this.getStrategyFitScore(template, p.regime, ivRankProxy, dte, liquidity, 45);
    return {
      regimeMatch: this.describeStrategyRegimeFit(template, p.regime),
      ivFit: this.describeStrategyIvFit(template, ivRankProxy),
      dteFit: this.describeStrategyDteFit(template, dte),
      liquidityCheck: liquidity >= 60 ? 'Usable' : 'Watch spreads',
      marginCheck: 'Margin unavailable',
      expiryRisk: dte <= 3 ? 'High weekly expiry compression' : 'Moderate expiry risk',
      eventRisk: 'No event feed connected',
      settlementWarning: this.selectedSymbol()?.asset_type === 'OPTSTK' ? 'Physical settlement warning near expiry' : 'Index options typically cash-settled',
      maxLossClarity: template.riskShape === 'Defined risk' ? 'Defined risk structure' : 'Tail risk / unlimited segments possible',
      slippageWarning: p.wideSpreadCount > 8 ? 'Wide spreads observed' : 'Spreads acceptable near active strikes',
    };
  });

  readonly strategyPayoff = computed(() => {
    const spot = this.underlyingPrice() ?? 0;
    const legs = this.strategyLegs();
    const strikes = legs.map((leg) => leg.strike);
    const minStrike = strikes.length ? Math.min(...strikes) : spot * 0.9;
    const maxStrike = strikes.length ? Math.max(...strikes) : spot * 1.1;
    const strikeBuffer = Math.max((maxStrike - minStrike) * 0.1, spot * 0.1);
    const range = spot > 0
      ? { min: Math.max(0, Math.min(spot * 0.9, minStrike - strikeBuffer)), max: Math.max(spot * 1.1, maxStrike + strikeBuffer) }
      : { min: 0, max: 1 };
    const points: StrategyPoint[] = [];
    const steps = 96;
    const lotSize = this.selectedSymbol()?.lot_size ?? 1;
    const lotMultiplier = this.lotMultiplier();
    for (let index = 0; index <= steps; index += 1) {
      const price = range.min + ((range.max - range.min) * index) / steps;
      let pnl = 0;
      for (const leg of legs) {
        const multiplier = leg.side === 'Buy' ? 1 : -1;
        const premium = leg.premium ?? 0;
        const intrinsic = leg.optionType === 'CE' ? Math.max(0, price - leg.strike) : Math.max(0, leg.strike - price);
        pnl += (intrinsic - premium) * multiplier * Math.max(1, leg.lots) * lotSize * lotMultiplier;
      }
      points.push({ price, pnl });
    }
    return {
      points,
      currentSpot: spot,
      breakevens: this.computeStrategyMetrics(points).breakevens,
    };
  });

  readonly canRenderPayoff = computed(() =>
    this.showStrategyBuilder()
    && this.strategyLegs().length > 0
    && this.strategyLegs().some((leg) => leg.premium != null)
    && (this.underlyingPrice() ?? 0) > 0,
  );

  readonly netGreeksSummary = computed<NetGreeksSummary>(() => {
    if (!this.showStrategyBuilder() || !this.hasGreeks()) {
      return { delta: null, gamma: null, theta: null, vega: null };
    }
    return this.strategyLegs().reduce((acc, leg) => {
      const contract = this.findContract(leg.strike, leg.optionType);
      const sign = leg.side === 'Buy' ? 1 : -1;
      acc.delta += (contract?.delta ?? 0) * sign * leg.lots;
      acc.gamma += (contract?.gamma ?? 0) * sign * leg.lots;
      acc.theta += (contract?.theta ?? 0) * sign * leg.lots;
      acc.vega += (contract?.vega ?? 0) * sign * leg.lots;
      return acc;
    }, { delta: 0, gamma: 0, theta: 0, vega: 0 });
  });

  readonly oiChartOptions = computed<EChartsCoreOption>(() => this.buildOiChartOptions(false));
  readonly oiChangeChartOptions = computed<EChartsCoreOption>(() => this.buildOiChartOptions(true));
  readonly ivSmileChartOptions = computed<EChartsCoreOption>(() => this.buildIvSmileChartOptions());
  readonly gammaChartOptions = computed<EChartsCoreOption>(() => this.buildGammaChartOptions());

  readonly strategyScenarioRows = computed(() => {
    const baseIv = this.positioning().atmIv ?? 0;
    const rows = ['IV down', 'IV flat', 'IV up'];
    const cols = ['Spot -2%', 'Spot -1%', 'Spot flat', 'Spot +1%', 'Spot +2%'];
    return rows.map((row, rowIndex) => ({
      label: row,
      cells: cols.map((col, colIndex) => {
        const ivBias = rowIndex === 0 ? -8 : rowIndex === 2 ? 10 : 0;
        const spotBias = Math.abs(colIndex - 2) * 10;
        const score = Math.max(0, Math.min(100, 35 + baseIv + ivBias + spotBias));
        return { label: col, score, level: this.toRiskLevel(score) };
      }),
    }));
  });

  readonly selectedExpiryDte = computed(() => {
    const expiry = this.selectedExpiry();
    return expiry ? this.getDte(expiry) : 0;
  });

  ngOnInit(): void {
    this.searchInput$.pipe(debounceTime(180), takeUntil(this.destroy$)).subscribe((value) => {
      this.chainSearch.set(value);
    });

    this.loadSymbols();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  setActiveTab(tab: OptionsTab): void {
    this.activeTab.set(tab);
  }

  getSnapshotAtmStrike(snapshot: ExpirySnapshot): number | null {
    return this.getAtmStrike(snapshot.response?.underlying_price ?? null, snapshot.rows.map((item) => item.strike));
  }

  handleSymbolChange(symbolId: string): void {
    const symbol = this.symbols().find((item) => item.id === symbolId);
    if (symbol) this.selectSymbol(symbol);
  }

  handleExpiryChange(expiryId: string): void {
    const expiry = this.expiries().find((item) => item.id === expiryId);
    if (expiry) this.selectExpiry(expiry);
  }

  setChainFilter(filter: ChainFilter): void {
    this.activeChainFilter.set(filter);
  }

  setChainDensity(density: ChainDensity): void {
    this.chainDensity.set(density);
  }

  onChainSearch(value: string): void {
    this.chainSearchDraft.set(value);
    this.searchInput$.next(value);
  }

  setStrategyFilter(filter: string): void {
    this.strategyFilter.set(filter);
  }

  setStrategySearch(value: string): void {
    this.strategySearch.set(value);
  }

  setStrategyShelfTab(tab: StrategyShelfTab): void {
    this.strategyShelfTab.set(tab);
  }

  setStrategyChartTab(tab: StrategyChartTab): void {
    this.strategyChartTab.set(tab);
  }

  adjustLotMultiplier(direction: -1 | 1): void {
    this.lotMultiplier.update((value) => Math.max(1, value + direction));
  }

  handleTemplateChange(strategyId: string): void {
    const strategy = this.strategyLibrary.find((item) => item.id === strategyId);
    if (strategy) this.loadTemplate(strategy);
  }

  loadTemplate(strategy: StrategyDefinition): void {
    this.selectedTemplateId.set(strategy.id);
    this.showStrategyBuilder.set(true);
    this.strategyLegs.set(
      strategy.legs.map((leg, index) => this.createStrategyLeg({ ...leg }, index)),
    );
    this.syncLegPremiums();
  }

  addLeg(): void {
    const atm = this.positioning().atmStrike ?? this.chainRows()[0]?.strike ?? 0;
    const index = this.strategyLegs().length;
    this.strategyLegs.update((legs) => [
      ...legs,
      this.createStrategyLeg({
        side: 'Buy',
        optionType: 'CE',
        strike: atm,
        lots: 1,
      }, index),
    ]);
    this.syncLegPremiums();
  }

  resetStrategy(): void {
    if (!this.showStrategyBuilder()) return;
    this.loadTemplate(this.selectedStrategyTemplate());
  }

  removeLeg(id: string): void {
    this.strategyLegs.update((legs) => legs.filter((leg) => leg.id !== id));
  }

  optimizeStrikes(): void {
    const atm = this.positioning().atmStrike;
    const interval = this.strikeInterval() || 50;
    if (atm == null) return;
    this.strategyLegs.update((legs) =>
      legs.map((leg, index) => ({
        ...leg,
        strike: this.findNearestStrike(atm + (index - Math.floor(legs.length / 2)) * interval),
      })),
    );
    this.syncLegPremiums();
  }

  updateLegStrike(legId: string, strike: number): void {
    this.strategyLegs.update((legs) => legs.map((leg) => leg.id === legId ? { ...leg, strike } : leg));
    this.syncLegPremiums();
  }

  updateLegType(legId: string, optionType: 'CE' | 'PE'): void {
    this.strategyLegs.update((legs) => legs.map((leg) => leg.id === legId ? { ...leg, optionType } : leg));
    this.syncLegPremiums();
  }

  updateLegSide(legId: string, side: 'Buy' | 'Sell'): void {
    this.strategyLegs.update((legs) => legs.map((leg) => leg.id === legId ? { ...leg, side } : leg));
  }

  updateLegLots(legId: string, lots: number): void {
    this.strategyLegs.update((legs) => legs.map((leg) => leg.id === legId ? { ...leg, lots: Math.max(1, Math.round(lots || 1)) } : leg));
  }

  stepLegStrike(legId: string, direction: -1 | 1): void {
    const strikes = this.chainRows().map((row) => row.strike).sort((left, right) => left - right);
    this.strategyLegs.update((legs) => legs.map((leg) => {
      if (leg.id !== legId) return leg;
      const currentIndex = strikes.findIndex((strike) => strike === leg.strike);
      if (currentIndex === -1) return leg;
      const nextIndex = Math.max(0, Math.min(strikes.length - 1, currentIndex + direction));
      return { ...leg, strike: strikes[nextIndex] };
    }));
    this.syncLegPremiums();
  }

  openStrategyBuilder(): void {
    this.showStrategyBuilder.set(true);
    if (!this.strategyLegs().length) {
      this.loadTemplate(this.selectedStrategyTemplate());
    }
  }

  resetStrategyPrices(): void {
    this.syncLegPremiums();
  }

  centerAtmRow(manual = true): void {
    if (!manual && !this.autoCenterScheduled) return;
    const container = this.chainScrollRef?.nativeElement;
    const atmStrike = this.positioning().atmStrike;
    if (!container || atmStrike == null) return;
    const targetRow = container.querySelector<HTMLElement>(`[data-strike="${atmStrike}"]`);
    if (!targetRow) return;
    container.scrollTop = targetRow.offsetTop - (container.clientHeight / 2) + (targetRow.clientHeight / 2);
    this.autoCenterScheduled = false;
  }

  private scheduleAtmCentering(): void {
    this.autoCenterScheduled = true;
    setTimeout(() => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => this.centerAtmRow(false));
      });
    }, 0);
  }

  selectSymbol(symbol: FnoSymbol): void {
    this.selectedSymbol.set(symbol);
    this.expiries.set([]);
    this.selectedExpiry.set(null);
    this.chainRows.set([]);
    this.calendarSnapshots.set([]);
    this.errorMessage.set(null);
    this.loading.set(true);
    this.fnoService.getExpiries(symbol.symbol).pipe(
      finalize(() => this.loading.set(false)),
      catchError(() => {
        this.errorMessage.set('Unable to load expiries');
        return of([] as FnoExpiry[]);
      }),
      takeUntil(this.destroy$),
    ).subscribe((expiries) => {
      const sorted = [...expiries].sort((left, right) => left.expiry_timestamp - right.expiry_timestamp);
      this.expiries.set(sorted);
      if (sorted.length) {
        const now = Date.now();
        const nearestFuture = sorted.find((expiry) => expiry.expiry_timestamp >= now) ?? sorted[0];
        this.selectExpiry(nearestFuture);
      }
    });
  }

  selectExpiry(expiry: FnoExpiry): void {
    this.selectedExpiry.set(expiry);
    this.fetchChain(expiry);
  }

  refresh(): void {
    const expiry = this.selectedExpiry();
    if (expiry) this.fetchChain(expiry);
  }

  retry(): void {
    this.errorMessage.set(null);
    this.refresh();
  }

  jumpToStrike(row: OptionChainRow): void {
    this.selectedStrike.set(row.strike);
  }

  trackByStrike = (_index: number, row: OptionChainRow) => row.strike;
  trackByText = (_index: number, value: string) => value;

  private loadSymbols(): void {
    this.loading.set(true);
    this.fnoService.getSymbols(undefined, undefined, true).pipe(
      finalize(() => this.loading.set(false)),
      catchError(() => {
        this.errorMessage.set('Unable to load symbols');
        return of([] as FnoSymbol[]);
      }),
      takeUntil(this.destroy$),
    ).subscribe((symbols) => {
      this.symbols.set(symbols);
      const preferred = symbols.find((symbol) => symbol.symbol === 'NIFTY') ?? symbols[0] ?? null;
      if (preferred) this.selectSymbol(preferred);
    });
  }

  private fetchChain(expiry: FnoExpiry): void {
    const symbol = this.selectedSymbol();
    if (!symbol) return;
    this.loading.set(true);
    this.errorMessage.set(null);
    this.fnoService.getOptionChain(symbol.symbol, expiry.expiry_timestamp).pipe(
      finalize(() => this.loading.set(false)),
      catchError(() => {
        this.errorMessage.set('Unable to load option chain');
        return of(null);
      }),
      takeUntil(this.destroy$),
    ).subscribe((response) => {
      if (!response) return;
      this.underlyingPrice.set(response.underlying_price);
      const grouped = this.groupByStrike(response.instruments, response.underlying_price);
      this.chainRows.set(grouped);
      this.lastUpdated.set(new Date());
      this.selectedStrike.set(this.getAtmStrike(response.underlying_price, grouped.map((row) => row.strike)));
      if (this.showStrategyBuilder() && this.strategyLegs().length) {
        this.syncLegPremiums();
      } else if (!this.showStrategyBuilder()) {
        this.strategyLegs.set([]);
      }
      this.loadCalendarSnapshots();
      this.scheduleAtmCentering();
    });
  }

  private loadCalendarSnapshots(): void {
    const symbol = this.selectedSymbol();
    const expiries = this.expiries().slice(0, 4);
    if (!symbol || !expiries.length) return;
    this.calendarLoading.set(true);
    forkJoin(
      expiries.map((expiry) =>
        this.fnoService.getOptionChain(symbol.symbol, expiry.expiry_timestamp).pipe(
          catchError(() => of(null)),
        ),
      ),
    ).pipe(
      finalize(() => this.calendarLoading.set(false)),
      takeUntil(this.destroy$),
    ).subscribe((responses) => {
      const snapshots = responses.map((response, index) => {
        const expiry = expiries[index];
        const rows = response ? this.groupByStrike(response.instruments, response.underlying_price) : [];
        const spot = response?.underlying_price ?? null;
        return {
          expiry,
          response,
          rows,
          totalOi: this.getTotalCallOi(rows) + this.getTotalPutOi(rows),
          pcr: this.getPcrFromOi(rows),
          maxPain: spot != null ? this.getMaxPain(rows, spot) : null,
          atmIv: spot != null ? this.getAtmIv(rows, this.getAtmStrike(spot, rows.map((row) => row.strike))) : null,
          liquidityScore: this.average(
            rows.flatMap((row) => [
              this.getLiquidityScore(row.call?.bid ?? null, row.call?.ask ?? null, row.call?.volume ?? null, row.call?.oi ?? null),
              this.getLiquidityScore(row.put?.bid ?? null, row.put?.ask ?? null, row.put?.volume ?? null, row.put?.oi ?? null),
            ]),
          ),
        } satisfies ExpirySnapshot;
      });
      this.calendarSnapshots.set(snapshots);
    });
  }

  private groupByStrike(instruments: OptionContract[], spot: number | null): OptionChainRow[] {
    const byStrike = new Map<number, OptionChainRow>();
    for (const contract of instruments) {
      const strike = contract.strike_price;
      const existing = byStrike.get(strike) ?? {
        strike,
        call: null,
        put: null,
        isATM: false,
        callItm: false,
        putItm: false,
      };
      if (contract.instrument_type === 'CE') existing.call = contract;
      if (contract.instrument_type === 'PE') existing.put = contract;
      byStrike.set(strike, existing);
    }
    const rows = [...byStrike.values()].sort((left, right) => left.strike - right.strike);
    const atmStrike = this.getAtmStrike(spot, rows.map((row) => row.strike));
    return rows.map((row) => ({
      ...row,
      isATM: atmStrike != null && row.strike === atmStrike,
      callItm: spot != null ? row.strike < spot : false,
      putItm: spot != null ? row.strike > spot : false,
    }));
  }

  private syncLegPremiums(): void {
    const expiry = this.selectedExpiry();
    if (!expiry) return;
    this.strategyLegs.update((legs) =>
      legs.map((leg) => {
        const contract = this.findContract(leg.strike, leg.optionType);
        return {
          ...leg,
          expiryTimestamp: expiry.expiry_timestamp,
          premium: contract?.last_price ?? leg.premium ?? null,
        };
      }),
    );
  }

  private findContract(strike: number, optionType: 'CE' | 'PE'): OptionContract | null {
    const row = this.chainRows().find((chainRow) => chainRow.strike === strike);
    return optionType === 'CE' ? row?.call ?? null : row?.put ?? null;
  }

  private createStrategyLeg(
    leg: Omit<StrategyLeg, 'id' | 'expiryTimestamp' | 'premium'>,
    index: number,
  ): StrategyLeg {
    const strike = this.findNearestStrike(leg.strike);
    const contract = this.findContract(strike, leg.optionType);
    return {
      id: `leg-${index}-${leg.optionType}-${leg.side}`,
      side: leg.side,
      optionType: leg.optionType,
      strike,
      expiryTimestamp: this.selectedExpiry()?.expiry_timestamp ?? null,
      premium: contract?.last_price ?? null,
      lots: leg.lots,
    };
  }

  private findNearestStrike(target: number): number {
    const strikes = this.chainRows().map((row) => row.strike);
    const fallback = strikes[0] ?? target;
    return this.getAtmStrike(target, strikes) ?? fallback;
  }

  private computeStrategyMetrics(points: StrategyPoint[]) {
    const pnls = points.map((point) => point.pnl);
    const maxProfit = Math.max(...pnls);
    const maxLoss = Math.min(...pnls);
    const lotSize = this.selectedSymbol()?.lot_size ?? 1;
    const multiplier = this.lotMultiplier();
    const netPremium = this.strategyLegs().reduce((sum, leg) => sum + ((leg.side === 'Buy' ? -1 : 1) * (leg.premium ?? 0) * leg.lots * lotSize * multiplier), 0);
    const breakevens: number[] = [];
    for (let index = 1; index < points.length; index += 1) {
      const prev = points[index - 1];
      const curr = points[index];
      if ((prev.pnl <= 0 && curr.pnl >= 0) || (prev.pnl >= 0 && curr.pnl <= 0)) {
        breakevens.push(curr.price);
      }
    }
    const rightSlope = points.length > 1 ? points[points.length - 1].pnl - points[points.length - 2].pnl : 0;
    const maxLossFinite = Number.isFinite(maxLoss) && rightSlope >= -0.001;
    const maxProfitFinite = Number.isFinite(maxProfit) && rightSlope <= 0.001;
    const riskReward = maxLossFinite && maxLoss < 0 && maxProfitFinite
      ? `${(Math.abs(maxProfit / maxLoss)).toFixed(2)}x`
      : '—';
    const projectedReturn = maxLossFinite && maxLoss < 0 && maxProfitFinite
      ? `${((maxProfit / Math.abs(maxLoss)) * 100).toFixed(0)}%`
      : '—';
    return { maxProfit, maxLoss, breakevens, netPremium, riskReward, projectedReturn, maxLossFinite, maxProfitFinite };
  }

  private strategyGreeks() {
    const totals = this.strategyLegs().reduce((acc, leg) => {
      const contract = this.findContract(leg.strike, leg.optionType);
      const multiplier = leg.side === 'Buy' ? 1 : -1;
      acc.delta += (contract?.delta ?? 0) * leg.lots * multiplier;
      acc.gamma += (contract?.gamma ?? 0) * leg.lots * multiplier;
      acc.theta += (contract?.theta ?? 0) * leg.lots * multiplier;
      acc.vega += (contract?.vega ?? 0) * leg.lots * multiplier;
      return acc;
    }, { delta: 0, gamma: 0, theta: 0, vega: 0 });
    return {
      delta: this.formatSignedMetric(totals.delta),
      gamma: this.formatSignedMetric(totals.gamma),
      theta: this.formatSignedMetric(totals.theta),
      vega: this.formatSignedMetric(totals.vega),
    };
  }

  private buildStrategyLibrary(): StrategyDefinition[] {
    const make = (
      id: string,
      name: StrategyDefinition['name'],
      category: StrategyDefinition['category'],
      costType: StrategyDefinition['costType'],
      ivPreference: StrategyDefinition['ivPreference'],
      riskShape: StrategyDefinition['riskShape'],
      dteFit: string,
      bestWhen: string,
      warning: string,
      description: string,
      legs: Array<Omit<StrategyLeg, 'id' | 'expiryTimestamp' | 'premium'>>,
      tags: string[],
    ): StrategyDefinition => ({ id, name, category, costType, ivPreference, riskShape, dteFit, bestWhen, warning, description, legs, tags });

    return [
      make('long-call', 'Long Call', 'Bullish', 'Debit', 'Long IV', 'Defined risk', '7-35D', 'Bullish move with defined risk', 'Time decay bites if move is slow.', 'Single-leg upside exposure.', [{ side: 'Buy', optionType: 'CE', strike: 0, lots: 1 }], ['bullish', 'single leg', '1 leg']),
      make('long-put', 'Long Put', 'Bearish', 'Debit', 'Long IV', 'Defined risk', '7-35D', 'Bearish move or hedge need', 'Theta decay if downside does not arrive.', 'Single-leg downside exposure.', [{ side: 'Buy', optionType: 'PE', strike: 0, lots: 1 }], ['bearish', 'single leg', '1 leg']),
      make('short-call', 'Short Call', 'Bearish', 'Credit', 'Short IV', 'Unlimited risk', '3-20D', 'Bearish or capped upside view', 'Unlimited upside risk.', 'Short naked call placeholder.', [{ side: 'Sell', optionType: 'CE', strike: 0, lots: 1 }], ['bearish', 'income', '1 leg']),
      make('short-put', 'Short Put', 'Bullish', 'Credit', 'Short IV', 'Tail risk', '3-20D', 'Bullish with premium capture', 'Downside assignment risk.', 'Short naked put placeholder.', [{ side: 'Sell', optionType: 'PE', strike: 0, lots: 1 }], ['bullish', 'income', '1 leg']),
      make('bull-call-spread', 'Bull Call Spread', 'Bullish', 'Debit', 'Long IV', 'Defined risk', '10-35D', 'Bullish trend with capped upside', 'Profit capped above short strike.', 'Defined-risk bullish vertical.', [{ side: 'Buy', optionType: 'CE', strike: -1, lots: 1 }, { side: 'Sell', optionType: 'CE', strike: 1, lots: 1 }], ['bullish', 'vertical', '2 legs']),
      make('bull-put-spread', 'Bull Put Spread', 'Bullish', 'Credit', 'Short IV', 'Defined risk', '7-25D', 'Range to mild bullish view', 'Losses can build if support breaks.', 'Defined-risk put credit spread.', [{ side: 'Sell', optionType: 'PE', strike: -1, lots: 1 }, { side: 'Buy', optionType: 'PE', strike: -3, lots: 1 }], ['bullish', 'vertical', 'credit']),
      make('bear-call-spread', 'Bear Call Spread', 'Bearish', 'Credit', 'Short IV', 'Defined risk', '7-25D', 'Range to mild bearish view', 'Short strike breach needs management.', 'Defined-risk call credit spread.', [{ side: 'Sell', optionType: 'CE', strike: 1, lots: 1 }, { side: 'Buy', optionType: 'CE', strike: 3, lots: 1 }], ['bearish', 'vertical', 'credit']),
      make('bear-put-spread', 'Bear Put Spread', 'Bearish', 'Debit', 'Long IV', 'Defined risk', '10-35D', 'Bearish move with defined risk', 'Profit capped below short strike.', 'Defined-risk bearish vertical.', [{ side: 'Buy', optionType: 'PE', strike: 1, lots: 1 }, { side: 'Sell', optionType: 'PE', strike: -1, lots: 1 }], ['bearish', 'vertical', '2 legs']),
      make('long-straddle', 'Long Straddle', 'Volatility', 'Debit', 'Long IV', 'Defined risk', '3-15D', 'Event move expected beyond breakeven', 'Expensive when IV is already rich.', 'Long call and put at ATM.', [{ side: 'Buy', optionType: 'CE', strike: 0, lots: 1 }, { side: 'Buy', optionType: 'PE', strike: 0, lots: 1 }], ['volatility', 'event', '2 legs']),
      make('short-straddle', 'Short Straddle', 'Income', 'Credit', 'Short IV', 'Unlimited risk', '1-10D', 'Pin/range regime with rich IV', 'Large move risk is substantial.', 'Short ATM call and put.', [{ side: 'Sell', optionType: 'CE', strike: 0, lots: 1 }, { side: 'Sell', optionType: 'PE', strike: 0, lots: 1 }], ['income', 'neutral', '2 legs']),
      make('long-strangle', 'Long Strangle', 'Volatility', 'Debit', 'Long IV', 'Defined risk', '5-20D', 'Expect move but want lower debit than straddle', 'Needs larger move than straddle.', 'Long OTM call and put.', [{ side: 'Buy', optionType: 'CE', strike: 2, lots: 1 }, { side: 'Buy', optionType: 'PE', strike: -2, lots: 1 }], ['volatility', '2 legs']),
      make('short-strangle', 'Short Strangle', 'Income', 'Credit', 'Short IV', 'Unlimited risk', '3-15D', 'Range/pin with room between walls', 'Tail risk outside short strikes.', 'Short OTM call and put.', [{ side: 'Sell', optionType: 'CE', strike: 2, lots: 1 }, { side: 'Sell', optionType: 'PE', strike: -2, lots: 1 }], ['income', 'neutral', '2 legs']),
      make('iron-condor', 'Iron Condor', 'Income', 'Credit', 'Short IV', 'Defined risk', '5-20D', 'Range or pin regime between walls', 'Low premium can make fit poor.', 'Defined-risk short volatility structure.', [{ side: 'Buy', optionType: 'PE', strike: -4, lots: 1 }, { side: 'Sell', optionType: 'PE', strike: -2, lots: 1 }, { side: 'Sell', optionType: 'CE', strike: 2, lots: 1 }, { side: 'Buy', optionType: 'CE', strike: 4, lots: 1 }], ['income', 'neutral', '4 legs']),
      make('iron-butterfly', 'Iron Butterfly', 'Income', 'Credit', 'Short IV', 'Defined risk', '3-10D', 'Expect tight pinning around ATM', 'Needs disciplined risk control if spot breaks.', 'Short ATM premium with wings.', [{ side: 'Buy', optionType: 'PE', strike: -4, lots: 1 }, { side: 'Sell', optionType: 'PE', strike: 0, lots: 1 }, { side: 'Sell', optionType: 'CE', strike: 0, lots: 1 }, { side: 'Buy', optionType: 'CE', strike: 4, lots: 1 }], ['income', 'pin', '4 legs']),
      make('call-butterfly', 'Long Call Butterfly', 'Neutral', 'Debit', 'Neutral IV', 'Defined risk', '7-25D', 'Expect spot to settle near center strike', 'Cheap structure but narrow target zone.', 'Three-strike call butterfly.', [{ side: 'Buy', optionType: 'CE', strike: -2, lots: 1 }, { side: 'Sell', optionType: 'CE', strike: 0, lots: 2 }, { side: 'Buy', optionType: 'CE', strike: 2, lots: 1 }], ['neutral', 'butterfly']),
      make('put-butterfly', 'Long Put Butterfly', 'Neutral', 'Debit', 'Neutral IV', 'Defined risk', '7-25D', 'Expect spot to settle near center strike', 'Narrow target zone.', 'Three-strike put butterfly.', [{ side: 'Buy', optionType: 'PE', strike: 2, lots: 1 }, { side: 'Sell', optionType: 'PE', strike: 0, lots: 2 }, { side: 'Buy', optionType: 'PE', strike: -2, lots: 1 }], ['neutral', 'butterfly']),
      make('broken-wing-bfly', 'Broken Wing Butterfly', 'Advanced', 'Debit', 'Neutral IV', 'Defined risk', '7-25D', 'Biased range with cheaper wing', 'Asymmetric payoff can still hide tail risk.', 'Asymmetric butterfly.', [{ side: 'Buy', optionType: 'CE', strike: -2, lots: 1 }, { side: 'Sell', optionType: 'CE', strike: 0, lots: 2 }, { side: 'Buy', optionType: 'CE', strike: 3, lots: 1 }], ['advanced', 'butterfly']),
      make('long-condor', 'Long Condor', 'Neutral', 'Debit', 'Neutral IV', 'Defined risk', '10-30D', 'Expect spot to stay inside wider range', 'Premium can be hard to collect if IV is low.', 'Wider-body condor.', [{ side: 'Buy', optionType: 'CE', strike: -4, lots: 1 }, { side: 'Sell', optionType: 'CE', strike: -2, lots: 1 }, { side: 'Sell', optionType: 'CE', strike: 2, lots: 1 }, { side: 'Buy', optionType: 'CE', strike: 4, lots: 1 }], ['neutral', 'condor']),
      make('short-condor', 'Short Condor', 'Advanced', 'Credit', 'Short IV', 'Defined risk', '5-20D', 'Expect move away from center zone', 'More complex management on breach.', 'Short condor variant.', [{ side: 'Sell', optionType: 'CE', strike: -4, lots: 1 }, { side: 'Buy', optionType: 'CE', strike: -2, lots: 1 }, { side: 'Buy', optionType: 'CE', strike: 2, lots: 1 }, { side: 'Sell', optionType: 'CE', strike: 4, lots: 1 }], ['advanced', 'condor']),
      make('call-ratio-spread', 'Call Ratio Spread', 'Advanced', 'Credit', 'Short IV', 'Tail risk', '7-20D', 'Mild bullish to range with capped upside view', 'Extra short call introduces tail risk.', 'Uneven call ratio.', [{ side: 'Buy', optionType: 'CE', strike: 0, lots: 1 }, { side: 'Sell', optionType: 'CE', strike: 2, lots: 2 }], ['advanced', 'ratio']),
      make('put-ratio-spread', 'Put Ratio Spread', 'Advanced', 'Credit', 'Short IV', 'Tail risk', '7-20D', 'Mild bearish to range with capped downside view', 'Extra short put introduces downside tail risk.', 'Uneven put ratio.', [{ side: 'Buy', optionType: 'PE', strike: 0, lots: 1 }, { side: 'Sell', optionType: 'PE', strike: -2, lots: 2 }], ['advanced', 'ratio']),
      make('call-ratio-backspread', 'Call Ratio Backspread', 'Bullish', 'Mixed', 'Long IV', 'Defined risk', '5-20D', 'Expect upside breakout and vol expansion', 'Can lose around body strikes.', 'Long more OTM calls than short calls.', [{ side: 'Sell', optionType: 'CE', strike: 0, lots: 1 }, { side: 'Buy', optionType: 'CE', strike: 2, lots: 2 }], ['bullish', 'ratio', 'volatility']),
      make('put-ratio-backspread', 'Put Ratio Backspread', 'Bearish', 'Mixed', 'Long IV', 'Defined risk', '5-20D', 'Expect downside breakdown and vol expansion', 'Can lose around body strikes.', 'Long more OTM puts than short puts.', [{ side: 'Sell', optionType: 'PE', strike: 0, lots: 1 }, { side: 'Buy', optionType: 'PE', strike: -2, lots: 2 }], ['bearish', 'ratio', 'volatility']),
      make('covered-call', 'Covered Call', 'Income', 'Credit', 'Short IV', 'Portfolio hedge', '15-45D', 'Long cash/futures holding with income overlay', 'Upside is capped.', 'Overlay placeholder without stock leg valuation.', [{ side: 'Sell', optionType: 'CE', strike: 2, lots: 1 }], ['hedge', 'income']),
      make('protective-put', 'Protective Put', 'Hedge', 'Debit', 'Long IV', 'Portfolio hedge', '7-45D', 'Need downside protection on existing holding', 'Hedge cost can drag returns.', 'Long put hedge placeholder.', [{ side: 'Buy', optionType: 'PE', strike: -1, lots: 1 }], ['hedge', 'protection']),
      make('collar', 'Collar', 'Hedge', 'Mixed', 'Neutral IV', 'Portfolio hedge', '15-45D', 'Protect downside while funding with short call', 'Upside capped, downside only partly protected.', 'Protective put plus covered call placeholder.', [{ side: 'Buy', optionType: 'PE', strike: -2, lots: 1 }, { side: 'Sell', optionType: 'CE', strike: 2, lots: 1 }], ['hedge', '2 legs']),
      make('protective-collar', 'Protective Collar', 'Hedge', 'Mixed', 'Neutral IV', 'Portfolio hedge', '15-45D', 'Defined hedge band around existing exposure', 'Requires underlying exposure outside this panel.', 'Collar for portfolio hedging.', [{ side: 'Buy', optionType: 'PE', strike: -1, lots: 1 }, { side: 'Sell', optionType: 'CE', strike: 1, lots: 1 }], ['hedge']),
      make('married-put', 'Married Put', 'Hedge', 'Debit', 'Long IV', 'Portfolio hedge', '15-45D', 'Protect new long exposure from downside', 'Premium cost reduces net upside.', 'Long stock plus long put placeholder.', [{ side: 'Buy', optionType: 'PE', strike: 0, lots: 1 }], ['hedge']),
      make('covered-put', 'Covered Put', 'Advanced', 'Credit', 'Short IV', 'Tail risk', '10-30D', 'Short underlying overlay with income view', 'Tail risk if market rallies hard.', 'Covered put placeholder.', [{ side: 'Sell', optionType: 'PE', strike: -2, lots: 1 }], ['advanced', 'income']),
      make('synthetic-long', 'Synthetic Long', 'Bullish', 'Mixed', 'Neutral IV', 'Tail risk', '5-30D', 'Bullish futures-like exposure with options', 'Downside behaves like long futures.', 'Long call plus short put.', [{ side: 'Buy', optionType: 'CE', strike: 0, lots: 1 }, { side: 'Sell', optionType: 'PE', strike: 0, lots: 1 }], ['synthetic', 'bullish']),
      make('synthetic-short', 'Synthetic Short', 'Bearish', 'Mixed', 'Neutral IV', 'Tail risk', '5-30D', 'Bearish futures-like exposure with options', 'Upside behaves like short futures.', 'Long put plus short call.', [{ side: 'Buy', optionType: 'PE', strike: 0, lots: 1 }, { side: 'Sell', optionType: 'CE', strike: 0, lots: 1 }], ['synthetic', 'bearish']),
      make('synthetic-future', 'Synthetic Future', 'Advanced', 'Mixed', 'Neutral IV', 'Tail risk', '5-30D', 'Need futures-like exposure without futures leg here', 'Directional risk behaves like futures.', 'Alias synthetic exposure template.', [{ side: 'Buy', optionType: 'CE', strike: 0, lots: 1 }, { side: 'Sell', optionType: 'PE', strike: 0, lots: 1 }], ['synthetic']),
      make('calendar-call', 'Calendar Call Spread', 'Neutral', 'Debit', 'Term structure', 'Defined risk', '15-45D', 'Expect pinning and front expiry decay', 'Requires multi-expiry execution.', 'Front short, back long call placeholder.', [{ side: 'Sell', optionType: 'CE', strike: 0, lots: 1 }, { side: 'Buy', optionType: 'CE', strike: 0, lots: 1 }], ['calendar', 'time spread']),
      make('calendar-put', 'Calendar Put Spread', 'Neutral', 'Debit', 'Term structure', 'Defined risk', '15-45D', 'Expect pinning and front expiry decay', 'Requires multi-expiry execution.', 'Front short, back long put placeholder.', [{ side: 'Sell', optionType: 'PE', strike: 0, lots: 1 }, { side: 'Buy', optionType: 'PE', strike: 0, lots: 1 }], ['calendar', 'time spread']),
      make('diagonal-call', 'Diagonal Call Spread', 'Bullish', 'Debit', 'Term structure', 'Defined risk', '15-45D', 'Bullish with term-structure view', 'Requires multi-expiry execution.', 'Strike- and expiry-shifted call spread.', [{ side: 'Sell', optionType: 'CE', strike: 1, lots: 1 }, { side: 'Buy', optionType: 'CE', strike: -1, lots: 1 }], ['diagonal', 'bullish']),
      make('diagonal-put', 'Diagonal Put Spread', 'Bearish', 'Debit', 'Term structure', 'Defined risk', '15-45D', 'Bearish with term-structure view', 'Requires multi-expiry execution.', 'Strike- and expiry-shifted put spread.', [{ side: 'Sell', optionType: 'PE', strike: -1, lots: 1 }, { side: 'Buy', optionType: 'PE', strike: 1, lots: 1 }], ['diagonal', 'bearish']),
      make('jade-lizard', 'Jade Lizard', 'Advanced', 'Credit', 'Short IV', 'Tail risk', '5-20D', 'Bullish/range premium harvest with no upside risk target', 'Downside tail still matters.', 'Short put plus call spread style placeholder.', [{ side: 'Sell', optionType: 'PE', strike: -2, lots: 1 }, { side: 'Sell', optionType: 'CE', strike: 2, lots: 1 }, { side: 'Buy', optionType: 'CE', strike: 4, lots: 1 }], ['advanced', 'income']),
      make('seagull', 'Seagull', 'Advanced', 'Mixed', 'Neutral IV', 'Defined risk', '10-30D', 'Directional view with financed hedge', 'Asymmetric risk can be misunderstood.', 'Three-leg financed structure.', [{ side: 'Buy', optionType: 'CE', strike: 0, lots: 1 }, { side: 'Sell', optionType: 'CE', strike: 2, lots: 1 }, { side: 'Sell', optionType: 'PE', strike: -2, lots: 1 }], ['advanced']),
      make('christmas-tree', 'Christmas Tree Spread', 'Advanced', 'Debit', 'Long IV', 'Defined risk', '10-30D', 'Moderate directional move with uneven wings', 'Complex payoff profile.', 'Uneven butterfly tree.', [{ side: 'Buy', optionType: 'CE', strike: -3, lots: 1 }, { side: 'Sell', optionType: 'CE', strike: -1, lots: 3 }, { side: 'Buy', optionType: 'CE', strike: 1, lots: 2 }], ['advanced']),
      make('box-spread', 'Box Spread', 'Advanced', 'Mixed', 'Neutral IV', 'Defined risk', '10-45D', 'Pricing dislocation check', 'Execution precision and funding costs matter.', 'Synthetic financing box placeholder.', [{ side: 'Buy', optionType: 'CE', strike: -2, lots: 1 }, { side: 'Sell', optionType: 'CE', strike: 2, lots: 1 }, { side: 'Buy', optionType: 'PE', strike: 2, lots: 1 }, { side: 'Sell', optionType: 'PE', strike: -2, lots: 1 }], ['advanced', 'arbitrage']),
      make('double-calendar', 'Double Calendar', 'Advanced', 'Debit', 'Term structure', 'Defined risk', '15-45D', 'Expect pinning around body with term premium', 'Needs multi-expiry chain depth.', 'Two-sided calendar placeholder.', [{ side: 'Sell', optionType: 'PE', strike: -2, lots: 1 }, { side: 'Buy', optionType: 'PE', strike: -2, lots: 1 }, { side: 'Sell', optionType: 'CE', strike: 2, lots: 1 }, { side: 'Buy', optionType: 'CE', strike: 2, lots: 1 }], ['advanced', 'calendar']),
      make('double-diagonal', 'Double Diagonal', 'Advanced', 'Debit', 'Term structure', 'Defined risk', '15-45D', 'Expect contained move with term edge', 'Needs multi-expiry execution.', 'Two-sided diagonal placeholder.', [{ side: 'Sell', optionType: 'PE', strike: -1, lots: 1 }, { side: 'Buy', optionType: 'PE', strike: -3, lots: 1 }, { side: 'Sell', optionType: 'CE', strike: 1, lots: 1 }, { side: 'Buy', optionType: 'CE', strike: 3, lots: 1 }], ['advanced', 'diagonal']),
      make('iron-fly', 'Iron Fly', 'Income', 'Credit', 'Short IV', 'Defined risk', '3-10D', 'Expect tight expiry pin around ATM', 'Breakout risk if spot leaves body fast.', 'Short ATM straddle with wings.', [{ side: 'Sell', optionType: 'PE', strike: 0, lots: 1 }, { side: 'Sell', optionType: 'CE', strike: 0, lots: 1 }, { side: 'Buy', optionType: 'PE', strike: -4, lots: 1 }, { side: 'Buy', optionType: 'CE', strike: 4, lots: 1 }], ['income', 'neutral']),
      make('ratio-iron-condor', 'Ratio Iron Condor', 'Advanced', 'Credit', 'Short IV', 'Tail risk', '5-20D', 'Want richer premium with asymmetry', 'Extra short leg raises tail risk.', 'Asymmetric condor.', [{ side: 'Buy', optionType: 'PE', strike: -4, lots: 1 }, { side: 'Sell', optionType: 'PE', strike: -2, lots: 1 }, { side: 'Sell', optionType: 'CE', strike: 2, lots: 2 }, { side: 'Buy', optionType: 'CE', strike: 5, lots: 1 }], ['advanced', 'condor']),
    ];
  }

  getAtmStrike(spot: number | null, strikes: number[]): number | null {
    if (spot == null || !strikes.length) return null;
    return [...strikes].sort((left, right) => Math.abs(left - spot) - Math.abs(right - spot))[0] ?? null;
  }

  getDte(expiry: FnoExpiry): number {
    return Math.max(0, Math.ceil((expiry.expiry_timestamp - Date.now()) / 86_400_000));
  }

  getDistanceFromMaxPain(spot: number | null, maxPain: number | null): string {
    if (spot == null || maxPain == null) return 'Max pain unavailable';
    const diff = spot - maxPain;
    const direction = diff === 0 ? 'at' : diff > 0 ? 'above' : 'below';
    return `${Math.abs(diff).toFixed(2)} ${direction} max pain`;
  }

  getMaxPainDistance(spot: number | null, maxPain: number | null): string {
    if (spot == null || maxPain == null) return 'Distance unavailable';
    const diff = Math.abs(spot - maxPain);
    return `${this.formatNumber(diff, 2)} away`;
  }

  getPcrRegime(pcr: number): string {
    if (!pcr) return 'Waiting for OI totals';
    if (pcr < 0.8) return 'Call-heavy positioning';
    if (pcr <= 1.1) return 'Balanced positioning';
    if (pcr <= 1.3) return 'Put-heavy positioning';
    return 'Defensive put build-up';
  }

  getTotalCallOi(chain: OptionChainRow[]): number {
    return chain.reduce((sum, row) => sum + (row.call?.oi ?? 0), 0);
  }

  getTotalPutOi(chain: OptionChainRow[]): number {
    return chain.reduce((sum, row) => sum + (row.put?.oi ?? 0), 0);
  }

  getPcrFromOi(chain: OptionChainRow[]): number {
    const calls = this.getTotalCallOi(chain);
    const puts = this.getTotalPutOi(chain);
    return calls > 0 ? Number((puts / calls).toFixed(2)) : 0;
  }

  getCallWall(chain: OptionChainRow[]): number | null {
    const max = this.getMaxOiStrike(chain, 'CE');
    return max?.strike ?? null;
  }

  getPutWall(chain: OptionChainRow[]): number | null {
    const max = this.getMaxOiStrike(chain, 'PE');
    return max?.strike ?? null;
  }

  getNearestCallWallAboveSpot(chain: OptionChainRow[], spot: number): number | null {
    return chain.filter((row) => row.strike >= spot).sort((left, right) => (right.call?.oi ?? 0) - (left.call?.oi ?? 0) || left.strike - right.strike)[0]?.strike ?? null;
  }

  getNearestPutWallBelowSpot(chain: OptionChainRow[], spot: number): number | null {
    return chain.filter((row) => row.strike <= spot).sort((left, right) => (right.put?.oi ?? 0) - (left.put?.oi ?? 0) || right.strike - left.strike)[0]?.strike ?? null;
  }

  getOiBalance(chain: OptionChainRow[]): 'Balanced' | 'Call-heavy' | 'Put-heavy' {
    const pcr = this.getPcrFromOi(chain);
    if (pcr < 0.9) return 'Call-heavy';
    if (pcr > 1.1) return 'Put-heavy';
    return 'Balanced';
  }

  getMaxOiStrike(chain: OptionChainRow[], side: 'CE' | 'PE'): { strike: number; value: number } | null {
    const values = chain.map((row) => ({ strike: row.strike, value: side === 'CE' ? (row.call?.oi ?? 0) : (row.put?.oi ?? 0) }));
    return values.sort((left, right) => right.value - left.value)[0] ?? null;
  }

  getMaxVolumeStrike(chain: OptionChainRow[]): { strike: number; value: number; side: 'CE' | 'PE' } | null {
    const values = chain.flatMap((row) => ([
      { strike: row.strike, value: row.call?.volume ?? 0, side: 'CE' as const },
      { strike: row.strike, value: row.put?.volume ?? 0, side: 'PE' as const },
    ]));
    return values.sort((left, right) => right.value - left.value)[0] ?? null;
  }

  getIvSkew(chain: OptionChainRow[]): number | null {
    const spot = this.underlyingPrice();
    if (spot == null || !chain.length) return null;
    const atm = this.getAtmStrike(spot, chain.map((row) => row.strike));
    if (atm == null) return null;
    const below = chain.filter((row) => row.strike < atm).slice(-3);
    const above = chain.filter((row) => row.strike > atm).slice(0, 3);
    const putWing = this.average(below.map((row) => row.put?.iv ?? null).filter((value): value is number => value != null));
    const callWing = this.average(above.map((row) => row.call?.iv ?? null).filter((value): value is number => value != null));
    if (putWing == null || callWing == null) return null;
    return putWing - callWing;
  }

  getAtmIv(chain: OptionChainRow[], atmStrike: number | null): number | null {
    const row = chain.find((item) => item.strike === atmStrike);
    if (!row) return null;
    const values = [row.call?.iv, row.put?.iv].filter((value): value is number => value != null);
    return values.length ? this.average(values) : null;
  }

  getPinRisk(spot: number | null, maxPain: number | null, strikeInterval: number): number {
    if (spot == null || maxPain == null || !strikeInterval) return 0;
    const distance = Math.abs(spot - maxPain);
    return Math.max(0, Math.min(100, 100 - (distance / strikeInterval) * 35));
  }

  getWallStrength(strikeOi: number, totalOi: number): number {
    if (!strikeOi || !totalOi) return 0;
    return Math.max(0, Math.min(100, (strikeOi / totalOi) * 400));
  }

  getBreakoutPressure(chain: OptionChainRow[], spot: number): number {
    const resistance = this.getNearestCallWallAboveSpot(chain, spot);
    const support = this.getNearestPutWallBelowSpot(chain, spot);
    if (resistance == null || support == null) return 0;
    const band = Math.max(1, resistance - support);
    const offset = Math.min(resistance - spot, spot - support);
    const wallOi = this.findCallOi(chain, resistance) + this.findPutOi(chain, support);
    const totalOi = this.getTotalCallOi(chain) + this.getTotalPutOi(chain);
    const concentration = totalOi > 0 ? wallOi / totalOi : 0;
    return Math.max(0, Math.min(100, concentration * 120 + (1 - offset / band) * 45));
  }

  getLiquidityScore(bid: number | null, ask: number | null, volume: number | null, oi: number | null): number {
    const spreadPenalty = this.getSpreadPercent(bid, ask, (bid != null && ask != null) ? (bid + ask) / 2 : null) * 12;
    const volumeScore = Math.min(40, Math.log10((volume ?? 0) + 1) * 10);
    const oiScore = Math.min(40, Math.log10((oi ?? 0) + 1) * 8);
    return Math.max(0, Math.min(100, 25 + volumeScore + oiScore - spreadPenalty));
  }

  getSpreadPercent(bid: number | null, ask: number | null, ltp: number | null): number {
    if (bid == null || ask == null || ltp == null || ltp === 0) return 0;
    return ((ask - bid) / ltp) * 100;
  }

  getFreshnessState(updatedAt: Date | null): FreshnessState {
    if (!updatedAt) return 'unknown';
    const seconds = (Date.now() - updatedAt.getTime()) / 1000;
    if (seconds <= 15) return 'fresh';
    if (seconds <= 60) return 'delayed';
    return 'stale';
  }

  classifyBuildUp(oiChange: number | null, priceChange: number | null): string {
    if (oiChange == null) return 'No OI change';
    if (priceChange == null) return oiChange >= 0 ? 'OI expansion' : 'OI contraction';
    if (priceChange > 0 && oiChange > 0) return 'Long buildup';
    if (priceChange < 0 && oiChange > 0) return 'Short buildup';
    if (priceChange > 0 && oiChange < 0) return 'Short covering';
    if (priceChange < 0 && oiChange < 0) return 'Long unwinding';
    return 'Balanced';
  }

  classifyOptionRegime(pcr: number, ivRank: number | null, pinRisk: number, wallDistance: number): RegimeLabel {
    const iv = ivRank ?? 0;
    if (pinRisk >= 75 && wallDistance <= Math.max(1, this.strikeInterval() || 1) * 2) return 'Pin';
    if (iv > 32 && wallDistance <= Math.max(1, this.strikeInterval() || 1) * 3) return 'Squeeze';
    if (pcr < 0.8 || pcr > 1.2) return 'Trend';
    if (wallDistance <= Math.max(1, this.strikeInterval() || 1) * 1.5) return 'Break Watch';
    if (pcr > 0) return 'Range';
    return 'Unknown';
  }

  getGammaExposure(chain: OptionChainRow[]): number[] | null {
    if (!this.hasGreeks()) return null;
    const spot = this.underlyingPrice() ?? 0;
    return chain.map((row) => (((row.call?.gamma ?? 0) * (row.call?.oi ?? 0)) - ((row.put?.gamma ?? 0) * (row.put?.oi ?? 0))) * spot);
  }

  getDeltaExposure(chain: OptionChainRow[]): number[] | null {
    if (!this.hasGreeks()) return null;
    const spot = this.underlyingPrice() ?? 0;
    return chain.map((row) => (((row.call?.delta ?? 0) * (row.call?.oi ?? 0)) + ((row.put?.delta ?? 0) * (row.put?.oi ?? 0))) * spot);
  }

  getStrategyFitScore(strategy: StrategyDefinition, regime: string, ivRank: number, dte: number, liquidity: number, risk: number): number {
    let score = 52;
    if (strategy.category === 'Income' && (regime === 'Pin' || regime === 'Range')) score += 20;
    if ((strategy.category === 'Bullish' && regime === 'Trend') || (strategy.category === 'Bearish' && regime === 'Trend')) score += 14;
    if (strategy.category === 'Volatility' && (regime === 'Squeeze' || ivRank < 18)) score += 16;
    if (strategy.ivPreference === 'Short IV' && ivRank > 20) score += 8;
    if (strategy.ivPreference === 'Long IV' && ivRank < 18) score += 8;
    if (strategy.riskShape === 'Defined risk') score += 6;
    if (dte <= 5 && strategy.category === 'Income') score += 6;
    if (dte > 25 && strategy.ivPreference === 'Term structure') score += 8;
    score += (liquidity - 50) * 0.18;
    score -= (risk - 40) * 0.1;
    return Math.max(0, Math.min(100, Math.round(score)));
  }

  private getMaxPain(chain: OptionChainRow[], spot: number): number | null {
    if (!chain.length) return null;
    let bestStrike = chain[0].strike;
    let minPain = Number.POSITIVE_INFINITY;
    for (const pivot of chain) {
      let pain = 0;
      for (const row of chain) {
        pain += (row.call?.oi ?? 0) * Math.max(0, pivot.strike - row.strike);
        pain += (row.put?.oi ?? 0) * Math.max(0, row.strike - pivot.strike);
      }
      if (pain < minPain) {
        minPain = pain;
        bestStrike = pivot.strike;
      }
    }
    return bestStrike ?? spot;
  }

  private percentile(values: number[], p: number): number {
    const sorted = [...values].sort((left, right) => left - right);
    if (!sorted.length) return 0;
    return sorted[Math.floor((sorted.length - 1) * p)];
  }

  private average(values: Array<number | null>): number {
    const filtered = values.filter((value): value is number => value != null && Number.isFinite(value));
    if (!filtered.length) return 0;
    return filtered.reduce((sum, value) => sum + value, 0) / filtered.length;
  }

  private findCallOi(chain: OptionChainRow[], strike: number): number {
    return chain.find((row) => row.strike === strike)?.call?.oi ?? 0;
  }

  private findPutOi(chain: OptionChainRow[], strike: number): number {
    return chain.find((row) => row.strike === strike)?.put?.oi ?? 0;
  }

  private getTopOiChange(chain: OptionChainRow[], side: 'CE' | 'PE'): { strike: number; value: number } | null {
    const values = chain.map((row) => ({ strike: row.strike, value: side === 'CE' ? (row.call?.oi_change ?? 0) : (row.put?.oi_change ?? 0) }));
    return values.sort((left, right) => Math.abs(right.value) - Math.abs(left.value))[0] ?? null;
  }

  private getNearestWallDistance(spot: number, resistance: number | null, support: number | null): number {
    const distances = [resistance != null ? Math.abs(resistance - spot) : Number.POSITIVE_INFINITY, support != null ? Math.abs(spot - support) : Number.POSITIVE_INFINITY];
    return Math.min(...distances);
  }

  describeSkew(skew: number): string {
    if (skew > 1.5) return 'Put premium';
    if (skew < -1.5) return 'Call premium';
    return 'Flat skew';
  }

  getSkewLabel(skew: number | null): string {
    if (skew == null) return 'Unavailable';
    return this.describeSkew(skew);
  }

  getVolatilityPressure(atmIv: number | null): string {
    if (atmIv == null) return 'Unavailable';
    if (atmIv > 28) return 'Elevated';
    if (atmIv > 18) return 'Rising';
    return 'Calm';
  }

  getRailToneColor(tone: RailTone): string {
    if (tone === 'primary') return 'var(--ae-blue)';
    if (tone === 'success') return '#15803d';
    if (tone === 'danger') return '#b91c1c';
    if (tone === 'warning') return '#b45309';
    return 'var(--ae-muted)';
  }

  getRailToneSoftColor(tone: RailTone): string {
    if (tone === 'primary') return 'rgba(0, 109, 255, 0.12)';
    if (tone === 'success') return 'rgba(22, 163, 74, 0.12)';
    if (tone === 'danger') return 'rgba(220, 38, 38, 0.10)';
    if (tone === 'warning') return 'rgba(245, 158, 11, 0.12)';
    return '#f8fafc';
  }

  private describeFreshness(state: FreshnessState): string {
    if (state === 'fresh') return 'Fresh snapshot';
    if (state === 'delayed') return 'Slightly delayed';
    if (state === 'stale') return 'Snapshot getting stale';
    return 'Awaiting snapshot';
  }

  private getFreshnessChipLabel(state: FreshnessState): string {
    if (state === 'fresh') return 'Fresh';
    if (state === 'delayed') return 'Delayed';
    if (state === 'stale') return 'Stale';
    return 'Unknown';
  }

  private getFreshnessTone(state: FreshnessState): RailTone {
    if (state === 'fresh') return 'success';
    if (state === 'delayed') return 'warning';
    if (state === 'stale') return 'danger';
    return 'neutral';
  }

  private getOiBalanceTone(balance: PositioningSummary['oiBalance']): RailTone {
    if (balance === 'Put-heavy') return 'success';
    if (balance === 'Call-heavy') return 'danger';
    return 'primary';
  }

  private getPressureLabel(value: number): string {
    if (value >= 70) return 'High';
    if (value >= 40) return 'Medium';
    return 'Low';
  }

  private buildStructureSummary(positioning: PositioningSummary, spot: number | null): { label: string; text: string } {
    if (spot == null) {
      return {
        label: 'Weak positioning signal',
        text: 'Positioning data is not available for this expiry yet.',
      };
    }
    const nearMaxPain = positioning.maxPain != null && Math.abs(spot - positioning.maxPain) <= Math.max(1, this.strikeInterval() || 1);
    const nearWall = this.getNearestWallDistance(spot, positioning.nearestResistance, positioning.nearestSupport) <= Math.max(1, this.strikeInterval() || 1);
    if (positioning.pinRisk >= 85) {
      return {
        label: 'High pin risk',
        text: 'Spot is sitting inside the max pain and wall cluster, so expiry magnetism is elevated.',
      };
    }
    if (positioning.oiBalance === 'Balanced' && (nearMaxPain || nearWall)) {
      return {
        label: 'Balanced, but pinned',
        text: 'PCR is balanced while spot sits close to max pain and the nearest wall cluster.',
      };
    }
    if (positioning.oiBalance === 'Put-heavy' && positioning.breakoutPressure >= 55) {
      return {
        label: 'Put-heavy pressure',
        text: 'Put OI leads the tape, with enough wall concentration to keep downside defense relevant.',
      };
    }
    if (positioning.oiBalance === 'Call-heavy' && positioning.breakoutPressure >= 55) {
      return {
        label: 'Call-heavy pressure',
        text: 'Call OI dominates nearby levels, so upside supply remains the cleaner read.',
      };
    }
    if (positioning.breakoutPressure >= 70) {
      return {
        label: 'Breakout pressure rising',
        text: 'Spot is leaning into nearby walls and the structure is tightening around active strikes.',
      };
    }
    if (positioning.oiBalance === 'Balanced') {
      return {
        label: 'Structure neutral',
        text: 'Positioning is broadly balanced, with no strong OI skew forcing a one-sided read yet.',
      };
    }
    return {
      label: 'Weak positioning signal',
      text: 'Open interest is present, but the current wall and pin setup does not yet form a strong directional story.',
    };
  }

  private buildStructureNote(positioning: PositioningSummary, spot: number | null): string {
    if (spot == null) return 'Read: positioning data unavailable for selected expiry.';
    const summary = this.buildStructureSummary(positioning, spot).label.toLowerCase();
    const resistance = positioning.nearestResistance != null ? this.formatNumber(positioning.nearestResistance, 0) : '—';
    const support = positioning.nearestSupport != null ? this.formatNumber(positioning.nearestSupport, 0) : '—';
    return `Read: ${summary}. Clean watch levels are ${resistance} resistance and ${support} support.`;
  }

  private normalizeProgress(value: number): number {
    if (!Number.isFinite(value) || value <= 0) return 0;
    return Math.max(8, Math.min(100, Math.round(value)));
  }

  private describeRegime(positioning: PositioningSummary): string {
    if (positioning.regime === 'Pin') return 'Spot near OI concentration';
    if (positioning.regime === 'Squeeze') return 'Walls are tight, gamma pressure rising';
    if (positioning.regime === 'Trend') return 'Positioning is one-sided';
    if (positioning.regime === 'Break Watch') return 'Spot is leaning on a wall';
    if (positioning.regime === 'Range') return 'Walls frame a working range';
    return 'Waiting for more structure';
  }

  toRiskLevel(score: number): RiskLevel {
    if (score >= 85) return 'Extreme';
    if (score >= 65) return 'High';
    if (score >= 40) return 'Medium';
    return 'Low';
  }

  private makeRiskCard(title: string, scoreValue: number, reason: string, dataUsed: string, watch: string) {
    return {
      title,
      scoreValue,
      score: this.toRiskLevel(scoreValue),
      reason,
      dataUsed,
      watch,
    };
  }

  private computeWallStrengthScore(
    oi: number,
    oiChange: number,
    volume: number,
    spot: number,
    strike: number,
    totalOi: number,
    contract: OptionContract | null,
  ): number {
    const oiScore = this.getWallStrength(oi, totalOi);
    const oiChangeScore = Math.max(0, Math.min(100, Math.log10(Math.abs(oiChange) + 1) * 20));
    const volumeScore = Math.max(0, Math.min(100, Math.log10(volume + 1) * 18));
    const distanceScore = Math.max(0, 100 - (Math.abs(strike - spot) / Math.max(1, this.strikeInterval() || 1)) * 12);
    const liquidityScore = this.getLiquidityScore(contract?.bid ?? null, contract?.ask ?? null, contract?.volume ?? null, contract?.oi ?? null);
    return Math.round((oiScore * 0.35) + (oiChangeScore * 0.2) + (volumeScore * 0.15) + (distanceScore * 0.15) + (liquidityScore * 0.15));
  }

  private getWallStatus(spot: number, strike: number, side: 'CE' | 'PE'): WallLevel['status'] {
    const interval = Math.max(1, this.strikeInterval() || 1);
    const diff = spot - strike;
    if (Math.abs(diff) <= interval * 0.4) return 'Testing';
    if (side === 'CE' && diff > interval * 0.4) return 'Broken';
    if (side === 'PE' && diff < -interval * 0.4) return 'Broken';
    if (Math.abs(diff) <= interval * 0.9) return 'Reclaimed';
    return 'Intact';
  }

  private describeStrategyRegimeFit(strategy: StrategyDefinition, regime: string): string {
    if (strategy.name === 'Iron Condor') return regime === 'Pin' || regime === 'Range' ? 'Good for range / pin structure' : 'Less suited outside a range';
    if (strategy.name === 'Long Straddle') return regime === 'Squeeze' || regime === 'Break Watch' ? 'Fits breakout / event structure' : 'Needs stronger catalyst';
    if (strategy.name === 'Bull Call Spread') return regime === 'Trend' ? 'Fits directional upside with defined risk' : 'Directional regime not strong enough';
    return `Best read through ${regime.toLowerCase()} structure`;
  }

  private describeStrategyIvFit(strategy: StrategyDefinition, ivRankProxy: number): string {
    if (strategy.ivPreference === 'Short IV') return ivRankProxy > 20 ? 'Premium capture supported by current IV' : 'IV may be too soft for short-vol setups';
    if (strategy.ivPreference === 'Long IV') return ivRankProxy < 22 ? 'Long-vol structures are less overpriced' : 'IV is not cheap';
    if (strategy.ivPreference === 'Term structure') return 'Needs full multi-expiry IV history';
    return 'Neutral IV dependence';
  }

  private describeStrategyDteFit(strategy: StrategyDefinition, dte: number): string {
    return `${strategy.dteFit} template, current ${dte}D`;
  }

  private buildOiChartOptions(isChange: boolean): EChartsCoreOption {
    const rows = this.filteredChainRows().slice(0, 24);
    const strikes = rows.map((row) => this.formatNumber(row.strike, 0));
    const callData = rows.map((row) => isChange ? (row.call?.oi_change ?? 0) : (row.call?.oi ?? 0));
    const putData = rows.map((row) => isChange ? (row.put?.oi_change ?? 0) : (row.put?.oi ?? 0));
    const spot = this.underlyingPrice();
    const atm = this.positioning().atmStrike;
    const maxPain = this.positioning().maxPain;
    return {
      animation: false,
      grid: { left: 52, right: 18, top: 40, bottom: 48 },
      legend: { top: 4, textStyle: { color: '#64748B', fontSize: 11 } },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        valueFormatter: (value: string | number) => typeof value === 'number' ? this.formatCompact(value) : String(value ?? '—'),
        formatter: (params: any) => {
          const index = params?.[0]?.dataIndex ?? 0;
          const strike = rows[index]?.strike;
          const call = callData[index] ?? 0;
          const put = putData[index] ?? 0;
          const dominance = Math.abs(call) === Math.abs(put) ? 'Balanced' : Math.abs(call) > Math.abs(put) ? 'Call-heavy' : 'Put-heavy';
          const interpretation = isChange ? this.classifyBuildUp(call + put, rows[index]?.call?.change ?? rows[index]?.put?.change ?? null) : dominance;
          return [
            `<strong>${this.formatNumber(strike ?? null, 0)}</strong>`,
            `Call ${isChange ? 'OI Chg' : 'OI'}: ${this.formatCompact(call)}`,
            `Put ${isChange ? 'OI Chg' : 'OI'}: ${this.formatCompact(put)}`,
            `Total: ${this.formatCompact(call + put)}`,
            isChange ? `Interpretation: ${interpretation}` : `Dominance: ${dominance}`,
          ].join('<br/>');
        },
      },
      xAxis: {
        type: 'category',
        data: strikes,
        axisLabel: { color: '#64748B', fontSize: 10, rotate: 35 },
        axisLine: { lineStyle: { color: '#CBD5E1' } },
      },
      yAxis: {
        type: 'value',
        axisLabel: { color: '#64748B', formatter: (value: number) => this.formatCompact(value) },
        splitLine: { lineStyle: { color: '#EEF2F7' } },
      },
      series: [
        {
          name: isChange ? 'Call OI Chg' : 'Call OI',
          type: 'bar',
          stack: 'oi',
          barMaxWidth: 20,
          itemStyle: { color: 'rgba(0, 109, 255, 0.8)', borderRadius: [4, 4, 0, 0] },
          data: callData,
        },
        {
          name: isChange ? 'Put OI Chg' : 'Put OI',
          type: 'bar',
          stack: 'oi',
          barMaxWidth: 20,
          itemStyle: { color: 'rgba(220, 38, 38, 0.75)', borderRadius: [4, 4, 0, 0] },
          data: putData,
        },
      ],
      markLine: {
        symbol: 'none',
        lineStyle: { color: '#94A3B8', type: 'dashed' },
        label: { color: '#475569', fontSize: 10 },
        data: [
          ...(spot != null ? [{ xAxis: this.formatNumber(this.getAtmStrike(spot, rows.map((row) => row.strike)) ?? null, 0), name: 'Spot' }] : []),
          ...(atm != null ? [{ xAxis: this.formatNumber(atm, 0), name: 'ATM' }] : []),
          ...(maxPain != null ? [{ xAxis: this.formatNumber(maxPain, 0), name: 'Max Pain' }] : []),
        ],
      },
    };
  }

  private buildIvSmileChartOptions(): EChartsCoreOption {
    const series = this.smileSeries();
    return {
      animation: false,
      grid: { left: 48, right: 16, top: 24, bottom: 40 },
      tooltip: {
        trigger: 'axis',
        formatter: (params: any) => {
          const point = series[params?.[0]?.dataIndex ?? 0];
          return [
            `<strong>${this.formatNumber(point?.strike ?? null, 0)}</strong>`,
            `CE IV: ${point?.callIv != null ? point.callIv.toFixed(1) + '%' : '—'}`,
            `PE IV: ${point?.putIv != null ? point.putIv.toFixed(1) + '%' : '—'}`,
            `Skew: ${point?.callIv != null && point?.putIv != null ? (point.putIv - point.callIv).toFixed(1) + ' pts' : '—'}`,
          ].join('<br/>');
        },
      },
      xAxis: {
        type: 'category',
        data: series.map((point) => this.formatNumber(point.strike, 0)),
        axisLabel: { color: '#64748B', fontSize: 10 },
      },
      yAxis: {
        type: 'value',
        axisLabel: { color: '#64748B', formatter: '{value}%' },
        splitLine: { lineStyle: { color: '#EEF2F7' } },
      },
      series: [
        {
          name: 'Call IV',
          type: 'line',
          smooth: true,
          symbol: 'circle',
          symbolSize: 6,
          itemStyle: { color: 'rgba(0, 109, 255, 0.85)' },
          lineStyle: { width: 2.2, color: 'rgba(0, 109, 255, 0.85)' },
          data: series.map((point) => point.callIv),
        },
        {
          name: 'Put IV',
          type: 'line',
          smooth: true,
          symbol: 'circle',
          symbolSize: 6,
          itemStyle: { color: 'rgba(220, 38, 38, 0.8)' },
          lineStyle: { width: 2.2, color: 'rgba(220, 38, 38, 0.8)' },
          data: series.map((point) => point.putIv),
        },
      ],
    };
  }

  private buildGammaChartOptions(): EChartsCoreOption {
    const series = this.gammaSeries();
    const atm = this.positioning().atmStrike;
    return {
      animation: false,
      grid: { left: 52, right: 16, top: 24, bottom: 44 },
      tooltip: {
        trigger: 'axis',
        formatter: (params: any) => {
          const item = series[params?.[0]?.dataIndex ?? 0];
          return `<strong>${this.formatNumber(item?.strike ?? null, 0)}</strong><br/>Estimated GEX: ${this.formatCompact(item?.value ?? 0)}`;
        },
      },
      xAxis: {
        type: 'category',
        data: series.map((item) => this.formatNumber(item.strike, 0)),
        axisLabel: { color: '#64748B', fontSize: 10 },
      },
      yAxis: {
        type: 'value',
        axisLabel: { color: '#64748B', formatter: (value: number) => this.formatCompact(value) },
        splitLine: { lineStyle: { color: '#EEF2F7' } },
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 22,
          data: series.map((item) => ({
            value: item.value,
            itemStyle: { color: item.value >= 0 ? 'rgba(0, 109, 255, 0.8)' : 'rgba(220, 38, 38, 0.75)' },
          })),
        },
      ],
      markLine: atm != null ? {
        symbol: 'none',
        lineStyle: { color: '#94A3B8', type: 'dashed' },
        label: { color: '#475569', fontSize: 10 },
        data: [{ xAxis: this.formatNumber(atm, 0), name: 'ATM' }],
      } : undefined,
    };
  }

  private buildPayoffChartOptions(): EChartsCoreOption {
    const payoff = this.strategyPayoff();
    const rows = this.chainRows();
    const selected = this.selectedOiContext().strike;
    return {
      animation: false,
      grid: { left: 56, right: 18, top: 26, bottom: 46 },
      tooltip: {
        trigger: 'axis',
        formatter: (params: any) => {
          const point = payoff.points[params?.[0]?.dataIndex ?? 0];
          const nearestStrike = this.getAtmStrike(point?.price ?? null, rows.map((row) => row.strike));
          const oiRow = rows.find((row) => row.strike === nearestStrike);
          return [
            `<strong>${this.formatNumber(point?.price ?? null, 2)}</strong>`,
            `Expiry P&L: ${this.formatCurrency(point?.pnl ?? 0)}`,
            `Target-date P&L: —`,
            `Call OI: ${oiRow?.call?.oi != null ? this.formatCompact(oiRow.call.oi) : '—'}`,
            `Put OI: ${oiRow?.put?.oi != null ? this.formatCompact(oiRow.put.oi) : '—'}`,
          ].join('<br/>');
        },
      },
      xAxis: {
        type: 'value',
        axisLabel: { color: '#64748B', formatter: (value: number) => this.formatCompact(value) },
        splitLine: { show: false },
      },
      yAxis: {
        type: 'value',
        axisLabel: { color: '#64748B', formatter: (value: number) => this.formatCompact(value) },
        splitLine: { lineStyle: { color: '#EEF2F7' } },
      },
      series: [
        {
          name: 'On Expiry',
          type: 'line',
          smooth: true,
          symbol: 'none',
          areaStyle: { color: 'rgba(0, 109, 255, 0.06)' },
          lineStyle: { width: 2.5, color: 'rgba(0, 109, 255, 0.9)' },
          data: payoff.points.map((point) => [point.price, point.pnl]),
          markLine: {
            symbol: 'none',
            lineStyle: { color: '#94A3B8', type: 'dashed' },
            label: { color: '#475569', fontSize: 10 },
            data: [
              { yAxis: 0, name: 'Zero P&L' },
              ...(payoff.currentSpot ? [{ xAxis: payoff.currentSpot, name: 'Spot' }] : []),
            ],
          },
          markPoint: selected != null ? {
            symbol: 'circle',
            symbolSize: 10,
            itemStyle: { color: '#DC2626' },
            data: [{ coord: [selected, 0], name: 'Selected strike' }],
          } : undefined,
        },
      ],
    };
  }

  onPayoffChartHover(event: { dataIndex?: number }): void {
    const point = this.strategyPayoff().points[event?.dataIndex ?? -1];
    if (!point) return;
    const strike = this.getAtmStrike(point.price, this.chainRows().map((row) => row.strike));
    if (strike != null) this.selectedStrike.set(strike);
  }

  isMarketOpen(): boolean {
    const now = new Date();
    const day = now.getDay();
    if (day === 0 || day === 6) return false;
    const minutes = now.getHours() * 60 + now.getMinutes();
    return minutes >= 555 && minutes <= 930;
  }

  formatNumber(value: number | null, digits = 0): string {
    if (value == null || !Number.isFinite(value)) return '—';
    return new Intl.NumberFormat('en-IN', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);
  }

  formatCompact(value: number): string {
    const abs = Math.abs(value);
    const sign = value < 0 ? '-' : '';
    if (abs < 1_000) return `${sign}${Number(abs.toFixed(abs < 100 ? 0 : 0))}`;
    if (abs < 100_000) return `${sign}${(abs / 1_000).toFixed(abs >= 10_000 ? 0 : 1).replace(/\.0$/, '')}K`;
    if (abs < 10_000_000) return `${sign}${(abs / 100_000).toFixed(abs >= 1_000_000 ? 0 : 1).replace(/\.0$/, '')}L`;
    return `${sign}${(abs / 10_000_000).toFixed(abs >= 100_000_000 ? 0 : 1).replace(/\.0$/, '')}Cr`;
  }

  signedCompact(value: number): string {
    return `${value >= 0 ? '+' : ''}${this.formatCompact(value)}`;
  }

  signedNumber(value: number, digits = 2): string {
    return `${value >= 0 ? '+' : ''}${this.formatNumber(value, digits)}`;
  }

  formatTime(date: Date): string {
    return new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(date);
  }

  formatCurrency(value: number): string {
    if (!Number.isFinite(value)) return '—';
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);
  }

  formatSignedMetric(value: number): string {
    return `${value >= 0 ? '+' : ''}${value.toFixed(2)}`;
  }
}
