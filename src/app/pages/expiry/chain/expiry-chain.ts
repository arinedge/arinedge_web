import { Component, OnInit, OnDestroy, signal, computed, inject } from '@angular/core';
import { DatePipe, DecimalPipe, PercentPipe } from '@angular/common';
import { Subject, interval, takeUntil } from 'rxjs';
import { FnoService } from '../../../shared/services/fno.service';
import { FnoSymbol, FnoExpiry, OptionContract, OptionChainRow, ChainAnalytics } from '../../../shared/models/fno.types';

type ViewMode = 'calls' | 'puts' | 'both';

@Component({
  selector: 'app-expiry-chain',
  imports: [DatePipe, DecimalPipe, PercentPipe],
  templateUrl: './expiry-chain.html',
  styleUrl: './expiry-chain.scss',
})
export class ExpiryChain implements OnInit, OnDestroy {
  readonly Math = Math;
  private readonly fnoService = inject(FnoService);
  private readonly destroy$ = new Subject<void>();
  private hasScrolledToAtm = false;

  readonly symbols = signal<FnoSymbol[]>([]);
  readonly selectedSymbol = signal<FnoSymbol | null>(null);
  readonly expiries = signal<FnoExpiry[]>([]);
  readonly selectedExpiry = signal<FnoExpiry | null>(null);
  readonly chain = signal<OptionChainRow[]>([]);
  readonly selectedStrike = signal<OptionChainRow | null>(null);
  readonly hoveredStrike = signal<OptionChainRow | null>(null);
  readonly showGreeks = signal(false);
  readonly viewMode = signal<ViewMode>('both');
  readonly loading = signal(false);
  readonly lastUpdated = signal<Date | null>(null);
  readonly underlyingPrice = signal<number>(0);

  // Filter to ±10% around ATM
  readonly filteredChain = computed(() => {
    const rows = this.chain();
    const up = this.underlyingPrice();
    if (!rows.length || !up) return rows;
    const band = up * 0.10;
    return rows.filter(r => Math.abs(r.strike - up) <= band);
  });

  readonly detailRow = computed(() => {
    return this.selectedStrike() ?? this.hoveredStrike();
  });

  readonly detailData = computed(() => {
    const row = this.detailRow();
    const up = this.underlyingPrice();
    if (!row || !up) return null;

    const dte = this.selectedExpiry() ? this.getDaysToExpiry(this.selectedExpiry()!.expiry_timestamp) : 0;

    const ce = row.call;
    const pe = row.put;

    // CE calculations
    const ceIntrinsic = ce ? Math.max(0, up - row.strike) : null;
    const ceTimeValue = ce && ce.last_price != null && ceIntrinsic != null ? ce.last_price - ceIntrinsic : null;
    const ceBreakeven = ce && ce.last_price != null ? row.strike + ce.last_price : null;

    // PE calculations
    const peIntrinsic = pe ? Math.max(0, row.strike - up) : null;
    const peTimeValue = pe && pe.last_price != null && peIntrinsic != null ? pe.last_price - peIntrinsic : null;
    const peBreakeven = pe && pe.last_price != null ? row.strike - pe.last_price : null;

    // Scenario: if market moves 1%
    const moveAmount = up * 0.01;
    const ceMove1 = ce?.delta != null ? moveAmount * ce.delta : null;
    const peMove1 = pe?.delta != null ? moveAmount * pe.delta : null;

    return {
      dte,
      ceIntrinsic, ceTimeValue, ceBreakeven, ceMove1,
      peIntrinsic, peTimeValue, peBreakeven, peMove1,
    };
  });

  readonly analytics = computed<ChainAnalytics>(() => {
    const rows = this.filteredChain();
    if (rows.length === 0) {
      return { pcr: 0, maxPain: 0, atmIv: 0, totalCeOi: 0, totalPeOi: 0, totalOi: 0, totalVolume: 0 };
    }

    let totalCeOi = 0;
    let totalPeOi = 0;
    let totalVolume = 0;
    let atmIvCe = 0;
    let atmIvPe = 0;
    let atmCount = 0;

    for (const row of rows) {
      if (row.call) {
        totalCeOi += row.call.oi ?? 0;
        totalVolume += row.call.volume ?? 0;
      }
      if (row.put) {
        totalPeOi += row.put.oi ?? 0;
        totalVolume += row.put.volume ?? 0;
      }
      if (row.isATM) {
        if (row.call?.iv) { atmIvCe += row.call.iv; atmCount++; }
        if (row.put?.iv) { atmIvPe += row.put.iv; atmCount++; }
      }
    }

    const pcr = totalCeOi > 0 ? totalPeOi / totalCeOi : 0;
    const atmIv = atmCount > 0 ? (atmIvCe + atmIvPe) / atmCount : 0;

    let maxPain = 0;
    let minPain = Infinity;
    for (const row of rows) {
      const cePain = row.call ? (row.call.oi ?? 0) * Math.max(0, this.underlyingPrice() - row.strike) : 0;
      const pePain = row.put ? (row.put.oi ?? 0) * Math.max(0, row.strike - this.underlyingPrice()) : 0;
      const totalPain = cePain + pePain;
      if (totalPain < minPain) {
        minPain = totalPain;
        maxPain = row.strike;
      }
    }

    return {
      pcr: Math.round(pcr * 100) / 100,
      maxPain,
      atmIv: Math.round(atmIv * 100) / 100,
      totalCeOi,
      totalPeOi,
      totalOi: totalCeOi + totalPeOi,
      totalVolume,
    };
  });

  readonly marketIntel = computed(() => {
    const rows = this.chain();
    const spot = this.underlyingPrice();
    const a = this.analytics();
    const exp = this.selectedExpiry();
    if (!rows.length || !spot || !exp) {
      return {
        atmStrike: 0, expectedMove: 0, expectedMovePct: 0,
        netGex: 0, netDex: 0, dte: 0,
        gammaRegime: '--' as string, dealerBias: '--' as string,
      };
    }

    const dte = this.getDaysToExpiry(exp.expiry_timestamp);
    const sorted = [...rows].sort((a, b) => a.strike - b.strike);
    const atmStrike = sorted.reduce((prev, curr) =>
      Math.abs(curr.strike - spot) < Math.abs(prev.strike - spot) ? curr : prev
    ).strike;

    const expectedMovePct = a.atmIv && dte > 0 ? 0.85 * a.atmIv * Math.sqrt(dte / 365) : 0;
    const expectedMove = expectedMovePct * spot;

    let netGex = 0;
    let netDex = 0;
    for (const row of rows) {
      if (row.call?.gamma != null && row.call?.oi) {
        netGex += row.call.gamma * row.call.oi * spot;
        netDex += (row.call.delta ?? 0) * row.call.oi * spot;
      }
      if (row.put?.gamma != null && row.put?.oi) {
        netGex -= row.put.gamma * row.put.oi * spot;
        netDex += (row.put.delta ?? 0) * row.put.oi * spot;
      }
    }

    const gammaRegime = netGex > 500_000 ? 'Long γ' : netGex < -500_000 ? 'Short γ' : 'Flat γ';
    const dealerBias = netDex > 1_000_000 ? 'Bullish' : netDex < -1_000_000 ? 'Bearish' : 'Neutral';

    return {
      atmStrike, expectedMove, expectedMovePct,
      netGex, netDex, dte,
      gammaRegime, dealerBias,
    };
  });

  readonly gammaProfile = computed(() => {
    const rows = this.filteredChain();
    const spot = this.underlyingPrice();
    if (!rows.length || !spot) return { data: [] as { strike: number; netGamma: number; isATM: boolean }[], max: 1 };
    let max = 0;
    const data = rows.map(row => {
      const cg = (row.call?.gamma ?? 0) * (row.call?.oi ?? 0) * spot;
      const pg = -((row.put?.gamma ?? 0) * (row.put?.oi ?? 0) * spot);
      const ng = cg + pg;
      if (Math.abs(ng) > max) max = Math.abs(ng);
      return { strike: row.strike, netGamma: ng, isATM: row.isATM };
    });
    return { data, max: max || 1 };
  });

  ngOnInit(): void {
    this.loadSymbols();

    // Start polling every 3s for live updates
    interval(3000).pipe(
      takeUntil(this.destroy$)
    ).subscribe(() => {
      const sym = this.selectedSymbol()?.symbol;
      const exp = this.selectedExpiry()?.expiry_timestamp;
      if (sym && exp) {
        this.fnoService.getOptionChain(sym, exp).subscribe({
          next: (response) => {
            if (response.underlying_price != null) {
              this.underlyingPrice.set(response.underlying_price);
            }
            const grouped = this.groupByStrike(response.instruments);
            this.chain.set(grouped);
            this.lastUpdated.set(new Date());
          },
        });
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadSymbols(): void {
    this.loading.set(true);
    this.fnoService.getSymbols(undefined, undefined, true).subscribe({
      next: (symbols) => {
        this.symbols.set(symbols);
        const nifty = symbols.find((s) => s.symbol === 'NIFTY');
        if (nifty) {
          this.selectSymbol(nifty);
        } else if (symbols.length > 0) {
          this.selectSymbol(symbols[0]);
        }
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  selectSymbol(symbol: FnoSymbol): void {
    this.selectedSymbol.set(symbol);
    this.loading.set(true);
    this.fnoService.getExpiries(symbol.symbol).subscribe({
      next: (expiries) => {
        this.expiries.set(expiries);
        const now = Date.now();
        const next = expiries
          .filter(e => e.expiry_timestamp > now)
          .sort((a, b) => a.expiry_timestamp - b.expiry_timestamp);
        this.selectExpiry(next.length > 0 ? next[0] : expiries[expiries.length - 1]);
      },
      error: () => this.loading.set(false),
    });
  }

  selectExpiry(expiry: FnoExpiry): void {
    this.selectedExpiry.set(expiry);
    this.loading.set(true);
    const symbol = this.selectedSymbol()?.symbol;
    if (!symbol) return;

    this.fnoService.subscribeChain(symbol, expiry.expiry_timestamp).subscribe({
      error: () => {},
    });
    this.fetchChain(symbol, expiry.expiry_timestamp);
  }

  private fetchChain(symbol: string, expiry: number): void {
    this.fnoService.getOptionChain(symbol, expiry).subscribe({
      next: (response) => {
        if (response.underlying_price != null) {
          this.underlyingPrice.set(response.underlying_price);
        }
        const grouped = this.groupByStrike(response.instruments);
        this.chain.set(grouped);
        this.lastUpdated.set(new Date());
        this.loading.set(false);
        this.scrollToAtm();
      },
      error: () => this.loading.set(false),
    });
  }

  private groupByStrike(instruments: OptionContract[]): OptionChainRow[] {
    const strikeMap = new Map<number, { call: OptionContract | null; put: OptionContract | null }>();

    for (const inst of instruments) {
      const entry = strikeMap.get(inst.strike_price) || { call: null, put: null };
      if (inst.instrument_type === 'CE') entry.call = inst;
      else if (inst.instrument_type === 'PE') entry.put = inst;
      strikeMap.set(inst.strike_price, entry);
    }

    const sorted = [...strikeMap.entries()].sort((a, b) => a[0] - b[0]);
    const tickSize = sorted.length > 1 ? Math.round(sorted[1][0] - sorted[0][0]) : 50;
    return sorted.map(([strike, { call, put }]) => ({
      strike,
      call,
      put,
      isATM: Math.abs(strike - this.underlyingPrice()) <= tickSize,
      callItm: call !== null && strike < this.underlyingPrice(),
      putItm: put !== null && strike > this.underlyingPrice(),
    }));
  }

  toggleGreeks(): void {
    this.showGreeks.update((v) => !v);
  }

  setViewMode(mode: ViewMode): void {
    this.viewMode.set(mode);
  }

  selectStrike(row: OptionChainRow): void {
    this.selectedStrike.set(this.selectedStrike()?.strike === row.strike ? null : row);
  }

  hoverStrike(row: OptionChainRow | null): void {
    this.hoveredStrike.set(row);
  }

  clearSelection(): void {
    this.selectedStrike.set(null);
  }

  getOiBarWidth(oi: number | null, maxOi: number): string {
    if (!oi || maxOi === 0) return '0%';
    return Math.min((oi / maxOi) * 100, 100) + '%';
  }

  formatNumber(value: number | null | undefined): string {
    if (value == null) return '-';
    if (Math.abs(value) >= 10000000) return (value / 10000000).toFixed(2) + 'Cr';
    if (Math.abs(value) >= 100000) return (value / 100000).toFixed(2) + 'L';
    if (Math.abs(value) >= 1000) return (value / 1000).toFixed(1) + 'K';
    return value.toFixed(2);
  }

  trackByStrike(_index: number, row: OptionChainRow): number {
    return row.strike;
  }

  getDaysToExpiry(timestamp: number): number {
    const now = Date.now();
    const diff = timestamp - now;
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  }

  private scrollToAtm(): void {
    if (this.hasScrolledToAtm) return;
    this.hasScrolledToAtm = true;

    const tryScroll = (retries = 8) => {
      setTimeout(() => {
        const el = document.querySelector('.row-atm');
        if (el) {
          el.scrollIntoView({ behavior: 'instant', block: 'center' });
        } else if (retries > 0) {
          tryScroll(retries - 1);
        }
      }, 100);
    };
    tryScroll();
  }

  readonly maxOi = computed(() => {
    const rows = this.filteredChain();
    let max = 0;
    for (const row of rows) {
      if (row.call?.oi && row.call.oi > max) max = row.call.oi;
      if (row.put?.oi && row.put.oi > max) max = row.put.oi;
    }
    return max || 1;
  });
}
