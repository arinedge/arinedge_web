import { Injectable, NgZone, inject, OnDestroy } from '@angular/core';
import { Observable, Subject, filter, shareReplay } from 'rxjs';
import { environment } from '../../../environments/environment';

interface MarketDataPoint {
  symbol: string;
  name: string;
  instrument_key: string;
  last_price: number;
  change: number | null;
  change_percent: number | null;
  source: string;
  fetched_at: string;
}

interface FiiDiiEntry {
  time_stamp: number;
  buy_amount: number;
  sell_amount: number;
  net_amount: number;
}

interface FiiDiiSegment {
  segment: string;
  latest: FiiDiiEntry | null;
}

interface FiiData {
  segments: FiiDiiSegment[];
  total_buy: number;
  total_sell: number;
  total_net: number;
}

interface DiiData {
  total_buy: number;
  total_sell: number;
  total_net: number;
}

export interface MarketDataResponse {
  status: string;
  market_status: Record<string, { status: string }>;
  indices: MarketDataPoint[];
  fii: FiiData | null;
  dii: DiiData | null;
  last_updated: string | null;
}

function getHttpUrl(): string {
  return `${environment.apiUrl}/api/v1/market/data`;
}

function getWsUrl(): string {
  return `${environment.wsUrl}/api/v1/market/ws`;
}

@Injectable({
  providedIn: 'root',
})
export class MarketDataService implements OnDestroy {
  private readonly zone = inject(NgZone);
  private ws: WebSocket | null = null;
  private messages = new Subject<MarketDataResponse>();
  private reconnectTimer: any = null;
  private destroyed = false;

  readonly marketData$: Observable<MarketDataResponse>;

  constructor() {
    this.marketData$ = this.messages.pipe(
      filter((d): d is MarketDataResponse => d !== null),
      shareReplay(1),
    );
    this.fetchInitial();
    this.connect();
  }

  private async fetchInitial(): Promise<void> {
    try {
      const res = await fetch(getHttpUrl());
      const data: MarketDataResponse = await res.json();
      this.messages.next(data);
    } catch {
      // WebSocket will deliver data when connected
    }
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.disconnect();
  }

  private connect(): void {
    if (this.ws?.readyState === WebSocket.OPEN || this.ws?.readyState === WebSocket.CONNECTING) return;

    this.zone.runOutsideAngular(() => {
      try {
        this.ws = new WebSocket(getWsUrl());
      } catch {
        this.scheduleReconnect();
        return;
      }

      this.ws.onmessage = (event) => {
        try {
          const text = typeof event.data === 'string' ? event.data : JSON.stringify(event.data);
          const data: MarketDataResponse = JSON.parse(text);
          this.messages.next(data);
        } catch { /* ignore malformed messages */ }
      };

      this.ws.onclose = () => {
        this.ws = null;
        this.scheduleReconnect();
      };

      this.ws.onerror = () => {
        this.ws?.close();
      };
    });
  }

  private scheduleReconnect(): void {
    if (this.destroyed) return;
    this.reconnectTimer = setTimeout(() => this.connect(), 5000);
  }

  private disconnect(): void {
    clearTimeout(this.reconnectTimer);
    this.ws?.close();
    this.ws = null;
  }
}
