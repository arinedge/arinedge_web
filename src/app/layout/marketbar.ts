import { Component, OnInit, OnDestroy, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subject, takeUntil } from 'rxjs';
import { MarketDataService, MarketDataResponse } from '../shared/services/market-data';

@Component({
  selector: 'app-marketbar',
  imports: [CommonModule],
  templateUrl: './marketbar.html',
  styleUrl: './marketbar.scss',
})
export class Marketbar implements OnInit, OnDestroy {
  private cdr = inject(ChangeDetectorRef);
  currentTime = '';
  marketStatus = 'CLOSED';
  marketOpen = false;
  private timer: any;
  private destroy$ = new Subject<void>();

  indices: MarketDataResponse['indices'] = [];
  fiiNet = 0;
  diiNet = 0;
  nseStatus = '';
  lastUpdated = '';
  sentimentPercent = 50;
  sentimentLabel = 'Neutral';
  stressLevel = 'Low';
  stressIndex = 1;
  readonly stressLevels = [1, 2, 3, 4, 5];

  constructor(private marketData: MarketDataService) {}

  ngOnInit(): void {
    this.updateClock();
    this.timer = setInterval(() => {
      this.updateClock();
      this.cdr.detectChanges();
    }, 1000);

    this.marketData.marketData$
      .pipe(takeUntil(this.destroy$))
      .subscribe((res) => this.onMarketData(res));
  }

  ngOnDestroy(): void {
    clearInterval(this.timer);
    this.destroy$.next();
    this.destroy$.complete();
  }

  private formatStatus(raw: string): string {
    const map: Record<string, string> = {
      'NORMAL_OPEN': 'OPEN',
      'PRE_OPEN': 'PRE-OPEN',
      'AUCTION': 'AUCTION',
      'CLOSING': 'CLOSING',
      'CLOSING_END': 'CLOSED',
      'HOLIDAY': 'HOLIDAY',
    };
    return map[raw] || raw;
  }

  private onMarketData(res: MarketDataResponse): void {
    this.indices = res.indices;
    this.nseStatus = this.formatStatus(res.market_status['NSE']?.status || '');
    this.marketOpen = ['NORMAL_OPEN', 'PRE_OPEN', 'AUCTION', 'CLOSING'].includes(res.market_status['NSE']?.status || '');
    this.lastUpdated = this.formatTimestamp(res.last_updated);
    if (res.fii) {
      this.fiiNet = res.fii.total_net;
    }
    if (res.dii) {
      this.diiNet = res.dii.total_net;
    }
    this.updateSentiment();
    this.updateStress();
    this.cdr.detectChanges();
  }

  private updateSentiment(): void {
    const net = this.fiiNet + this.diiNet;
    if (net > 500000000) {
      this.sentimentPercent = 85;
      this.sentimentLabel = 'Bullish';
    } else if (net > 100000000) {
      this.sentimentPercent = 65;
      this.sentimentLabel = 'Mildly Bullish';
    } else if (net < -500000000) {
      this.sentimentPercent = 15;
      this.sentimentLabel = 'Bearish';
    } else if (net < -100000000) {
      this.sentimentPercent = 35;
      this.sentimentLabel = 'Mildly Bearish';
    } else {
      this.sentimentPercent = 50;
      this.sentimentLabel = 'Neutral';
    }
  }

  private updateStress(): void {
    const vix = this.getIndex('INDIA_VIX');
    const vixVal = vix?.last_price ?? 0;
    if (vixVal >= 30) {
      this.stressLevel = 'High';
      this.stressIndex = 5;
    } else if (vixVal >= 22) {
      this.stressLevel = 'Medium';
      this.stressIndex = 3;
    } else if (vixVal >= 16) {
      this.stressLevel = 'Moderate';
      this.stressIndex = 2;
    } else {
      this.stressLevel = 'Low';
      this.stressIndex = 1;
    }
  }

  getIndex(symbol: string): MarketDataResponse['indices'][0] | undefined {
    return this.indices.find((i) => i.symbol === symbol);
  }

  formatPrice(val: number | null | undefined): string {
    if (val == null) return '--';
    return val.toLocaleString('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: 2 });
  }

  formatChange(val: number | null | undefined): string {
    if (val == null) return '';
    return val >= 0 ? `+${val.toLocaleString('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: 2 })}` : val.toLocaleString('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: 2 });
  }

  private formatTimestamp(ts: string | null): string {
    if (!ts) return '';
    const d = new Date(ts);
    const istOffset = 5.5 * 60 * 60 * 1000;
    const ist = new Date(d.getTime() + istOffset + d.getTimezoneOffset() * 60 * 1000);
    const hours = ist.getHours().toString().padStart(2, '0');
    const minutes = ist.getMinutes().toString().padStart(2, '0');
    return `${hours}:${minutes} IST`;
  }

  formatCrores(val: number): string {
    const prefix = val >= 0 ? '+' : '';
    return `${prefix}₹${Math.abs(val).toLocaleString('en-IN', { maximumFractionDigits: 0 })}Cr`;
  }

  private updateClock(): void {
    const now = new Date();
    const istOffset = 5.5 * 60 * 60 * 1000;
    const ist = new Date(now.getTime() + istOffset + now.getTimezoneOffset() * 60 * 1000);

    let hours = ist.getHours();
    const minutes = ist.getMinutes().toString().padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12 || 12;
    this.currentTime = `${hours.toString().padStart(2, '0')}:${minutes}${ampm}`;

    const day = ist.getDay();
    const totalMinutes = ist.getHours() * 60 + ist.getMinutes();
    const marketOpenMin = 9 * 60 + 15;
    const marketCloseMin = 15 * 60 + 30;

    this.marketOpen = day >= 1 && day <= 5 && totalMinutes >= marketOpenMin && totalMinutes < marketCloseMin;
    this.marketStatus = this.marketOpen ? 'OPEN' : 'CLOSED';
  }
}
