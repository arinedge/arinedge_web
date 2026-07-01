import { environment } from '../../../environments/environment';

type Resolution = '1D' | '1W' | '1M';

interface PriceRow {
  date: string;
  open: number | null;
  high: number | null;
  low: number | null;
  close: number | null;
  volume: number | null;
}

interface Bar {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

interface PriceHistoryResponse {
  entity?: {
    stock?: {
      symbol?: string;
      exchange_symbol?: string;
      company_name?: string;
      slug?: string;
    };
  };
  sections?: {
    price_history?: {
      status?: string;
      payload?: { prices?: PriceRow[] };
    };
  };
}

const SUPPORTED_RESOLUTIONS: Resolution[] = ['1D', '1W', '1M'];

interface StockSearchItem {
  symbol: string;
  company_name: string;
  exchange: string;
  ticker: string;
  sector?: string | null;
}

function cleanSymbol(value: string): string {
  const symbol = value.toUpperCase().split(':').pop()?.replace(/\.NS$/, '').trim() || '';
  return symbol.replace(/[^A-Z0-9&-]/g, '');
}

function validBar(row: PriceRow): row is PriceRow & { open: number; high: number; low: number; close: number } {
  return [row.open, row.high, row.low, row.close].every((value) => typeof value === 'number' && Number.isFinite(value));
}

function bucketStart(time: number, resolution: Resolution): number {
  const date = new Date(time);
  if (resolution === '1D') return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  if (resolution === '1M') return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1);

  const day = date.getUTCDay() || 7;
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() - day + 1);
}

function aggregateBars(rows: PriceRow[], resolution: Resolution): Bar[] {
  const bars = rows
    .filter(validBar)
    .map((row) => ({
      time: Date.parse(`${row.date}T00:00:00Z`),
      open: row.open,
      high: row.high,
      low: row.low,
      close: row.close,
      volume: Number(row.volume) || 0,
    }))
    .filter((bar) => Number.isFinite(bar.time))
    .sort((a, b) => a.time - b.time);

  if (resolution === '1D') return bars;

  const grouped = new Map<number, Bar>();
  for (const bar of bars) {
    const time = bucketStart(bar.time, resolution);
    const current = grouped.get(time);
    if (!current) {
      grouped.set(time, { ...bar, time });
      continue;
    }
    current.high = Math.max(current.high, bar.high);
    current.low = Math.min(current.low, bar.low);
    current.close = bar.close;
    current.volume += bar.volume;
  }
  return [...grouped.values()].sort((a, b) => a.time - b.time);
}

export class NseStockDatafeed {
  private readonly pricesPromises = new Map<string, Promise<PriceRow[]>>();
  private readonly searchResults = new Map<string, StockSearchItem>();

  onReady(callback: (configuration: unknown) => void): void {
    queueMicrotask(() => callback({
      supported_resolutions: SUPPORTED_RESOLUTIONS,
      supports_search: true,
      supports_marks: false,
      supports_timescale_marks: false,
      supports_time: true,
      exchanges: [{ value: 'NSE', name: 'NSE', desc: 'National Stock Exchange of India' }],
      symbols_types: [{ name: 'Equity', value: 'stock' }],
    }));
  }

  searchSymbols(
    query: string,
    _exchange: string,
    _type: string,
    callback: (items: unknown[]) => void,
  ): void {
    const params = new URLSearchParams({ query: query.trim(), limit: '30' });
    fetch(`${environment.apiUrl}/api/v1/stocks/search?${params}`)
      .then(async (response) => {
        if (!response.ok) throw new Error(`Symbol search failed (${response.status}).`);
        return response.json() as Promise<{ results?: StockSearchItem[] }>;
      })
      .then((response) => {
        const results = response.results || [];
        results.forEach((item) => this.searchResults.set(cleanSymbol(item.symbol), item));
        callback(results.map((item) => ({
          symbol: cleanSymbol(item.symbol),
          full_name: `${item.exchange || 'NSE'}:${cleanSymbol(item.symbol)}`,
          description: item.company_name,
          exchange: item.exchange || 'NSE',
          ticker: cleanSymbol(item.symbol),
          type: 'stock',
        })));
      })
      .catch(() => callback([]));
  }

  resolveSymbol(
    symbolName: string,
    onResolve: (symbolInfo: unknown) => void,
    onError: (reason: string) => void,
  ): void {
    const symbol = cleanSymbol(symbolName);
    if (!symbol) {
      onError('Invalid NSE symbol.');
      return;
    }
    const result = this.searchResults.get(symbol);

    queueMicrotask(() => onResolve({
      ticker: symbol,
      name: symbol,
      full_name: `NSE:${symbol}`,
      description: result?.company_name || symbol,
      type: 'stock',
      session: '0915-1530',
      timezone: 'Asia/Kolkata',
      exchange: 'NSE',
      listed_exchange: 'NSE',
      format: 'price',
      pricescale: 100,
      minmov: 1,
      has_intraday: false,
      has_daily: true,
      has_weekly_and_monthly: true,
      supported_resolutions: SUPPORTED_RESOLUTIONS,
      volume_precision: 0,
      data_status: 'endofday',
      currency_code: 'INR',
    }));
  }

  async getBars(
    symbolInfo: { ticker?: string; name?: string },
    resolution: Resolution,
    periodParams: { from: number; to: number; countBack?: number },
    onResult: (bars: Bar[], meta: { noData: boolean }) => void,
    onError: (reason: string) => void,
  ): Promise<void> {
    try {
      const symbol = cleanSymbol(symbolInfo.ticker || symbolInfo.name || '');
      if (!symbol) throw new Error('The selected symbol is invalid.');
      const prices = await this.loadPrices(symbol);
      const bars = aggregateBars(prices, SUPPORTED_RESOLUTIONS.includes(resolution) ? resolution : '1D');
      const from = periodParams.from * 1000;
      const to = periodParams.to * 1000;
      let selected = bars.filter((bar) => bar.time >= from && bar.time < to);

      if (periodParams.countBack && selected.length < periodParams.countBack) {
        const beforeTo = bars.filter((bar) => bar.time < to);
        selected = beforeTo.slice(-periodParams.countBack);
      }
      onResult(selected, { noData: selected.length === 0 });
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Unable to load stock price history.');
    }
  }

  subscribeBars(): void {
    // stock_prices is an end-of-day table; the widget requests fresh history on reload.
  }

  unsubscribeBars(): void {}

  getServerTime(callback: (time: number) => void): void {
    callback(Math.floor(Date.now() / 1000));
  }

  private loadPrices(symbol: string): Promise<PriceRow[]> {
    let request = this.pricesPromises.get(symbol);
    if (!request) {
      request = fetch(`${environment.apiUrl}/api/v1/stocks/${encodeURIComponent(symbol)}/chart?limit=10000`)
        .then(async (response) => {
          if (!response.ok) throw new Error(`Price history request failed (${response.status}).`);
          return response.json() as Promise<PriceHistoryResponse>;
        })
        .then((response) => {
          const prices = (response as unknown as { bars?: PriceRow[] }).bars;
          if (!prices?.length) throw new Error(`No ${symbol} price rows are available.`);
          return prices;
        });
      this.pricesPromises.set(symbol, request);
    }
    return request;
  }
}
