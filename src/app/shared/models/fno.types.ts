export interface FnoSymbol {
  id: string;
  symbol: string;
  name: string;
  segment: string;
  exchange: string;
  asset_type: string;
  lot_size: number;
  tick_size: number;
  freeze_quantity: number | null;
  minimum_lot: number;
  qty_multiplier: number;
  weekly: boolean;
  is_active: boolean;
}

export interface FnoExpiry {
  id: string;
  symbol_id: string;
  expiry_date: string;
  expiry_timestamp: number;
  weekly: boolean;
  is_active: boolean;
  // Computed client-side
  days_to_expiry?: number;
}

export interface OptionContract {
  instrument_key: string;
  trading_symbol: string;
  instrument_type: 'CE' | 'PE';
  strike_price: number;
  lot_size: number;
  tick_size: number;
  asset_type: string;
  underlying_symbol: string;
  name: string;
  exchange: string;
  last_price: number | null;
  change: number | null;
  change_percent: number | null;
  bid: number | null;
  ask: number | null;
  volume: number | null;
  oi: number | null;
  oi_change: number | null;
  iv: number | null;
  delta: number | null;
  gamma: number | null;
  theta: number | null;
  vega: number | null;
  rho: number | null;
}

export interface OptionChainResponse {
  underlying_symbol: string;
  underlying_price: number | null;
  expiry_date: string;
  expiry_timestamp: number;
  instruments: OptionContract[];
}

export interface FnoSymbolsListResponse {
  symbols: FnoSymbol[];
  total: number;
}

export interface FnoExpiriesListResponse {
  expiries: FnoExpiry[];
  total: number;
}

export interface OptionChainRow {
  strike: number;
  call: OptionContract | null;
  put: OptionContract | null;
  isATM: boolean;
  callItm: boolean;
  putItm: boolean;
}

export interface ChainAnalytics {
  pcr: number;
  maxPain: number;
  atmIv: number;
  totalCeOi: number;
  totalPeOi: number;
  totalOi: number;
  totalVolume: number;
}
