import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, interval, switchMap, map, shareReplay } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  FnoSymbol,
  FnoExpiry,
  OptionChainResponse,
  FnoSymbolsListResponse,
  FnoExpiriesListResponse,
} from '../models/fno.types';

@Injectable({ providedIn: 'root' })
export class FnoService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/api/v1/fno`;

  getSymbols(search?: string, assetType?: string, nifty50?: boolean): Observable<FnoSymbol[]> {
    const params: Record<string, string> = {};
    if (search) params['search'] = search;
    if (assetType) params['asset_type'] = assetType;
    if (nifty50) params['nifty50'] = 'true';
    return this.http
      .get<FnoSymbolsListResponse>(`${this.baseUrl}/symbols`, { params })
      .pipe(map((r) => r.symbols));
  }

  getExpiries(symbol: string): Observable<FnoExpiry[]> {
    return this.http
      .get<FnoExpiriesListResponse>(`${this.baseUrl}/symbols/${symbol}/expiries`)
      .pipe(map((r) => r.expiries));
  }

  getOptionChain(
    underlyingSymbol: string,
    expiry: number
  ): Observable<OptionChainResponse> {
    return this.http.get<OptionChainResponse>(
      `${this.baseUrl}/option-chain`,
      {
        params: {
          underlying_symbol: underlyingSymbol,
          expiry: expiry.toString(),
        },
      }
    );
  }

  subscribeChain(underlyingSymbol: string, expiry: number): Observable<{ subscribed: number }> {
    return this.http.post<{ subscribed: number }>(
      `${this.baseUrl}/subscribe`,
      { underlying_symbol: underlyingSymbol, expiry }
    );
  }

  pollOptionChain(
    underlyingSymbol: string,
    expiry: number,
    intervalMs: number = 3000
  ): Observable<OptionChainResponse> {
    return interval(intervalMs).pipe(
      switchMap(() => this.getOptionChain(underlyingSymbol, expiry)),
      shareReplay(1)
    );
  }
}
