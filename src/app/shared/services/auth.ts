import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, catchError, tap, throwError, finalize, of, switchMap, map } from 'rxjs';
import { environment } from '../../../environments/environment';

interface ApiUser {
  id: string;
  public_id: string;
  username: string;
  full_name: string;
  email: string;
  role?: string;
  mobile?: string;
  is_email_verified?: boolean;
  is_logged_in?: boolean;
  last_login_at?: string;
  login_count?: number;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

interface LoginResponse {
  access_token: string;
  token_type: string;
  email_verified?: boolean;
  user: ApiUser;
}

interface RefreshResponse {
  access_token: string;
  token_type: string;
}

interface User {
  public_id: string;
  name: string;
  email: string;
  username: string;
  role?: string;
  mobile?: string;
}

const API_BASE = `${environment.apiUrl}/api/v1/auth`;

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly _user = signal<User | null>(null);
  private readonly _token = signal<string | null>(null);
  private readonly _loading = signal(false);
  private readonly _restoring = signal(false);

  readonly user = this._user.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly restoring = this._restoring.asReadonly();
  readonly isAuthenticated = computed(() => !!this._token());
  readonly getToken = computed(() => this._token());

  constructor() {
    // Clear legacy localStorage tokens to force migration
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }

  ensureAuthenticated(): Observable<boolean> {
    if (this._token()) {
      return of(true);
    }
    return this.refreshToken().pipe(
      switchMap(() => {
        if (!this._user()) {
          return this.fetchProfile().pipe(
            map(() => true),
            catchError(() => of(false)),
          );
        }
        return of(true);
      }),
      catchError(() => of(false)),
    );
  }

  fetchProfile(): Observable<void> {
    return this.http.get<{ user: ApiUser }>(`${API_BASE}/me`, { withCredentials: true }).pipe(
      tap((res) => {
        const u = res.user;
        const user: User = {
          public_id: u.public_id,
          name: u.full_name,
          email: u.email,
          username: u.username,
          role: u.role,
          mobile: u.mobile,
        };
        this._user.set(user);
      }),
      map(() => void 0),
      catchError((err) => {
        return throwError(() => err);
      }),
    );
  }

  login(email: string, password: string): Observable<LoginResponse> {
    this._loading.set(true);
    return this.http
      .post<LoginResponse>(`${API_BASE}/login`, { email, password }, { withCredentials: true })
      .pipe(
        tap((res) => {
          this._token.set(res.access_token);
          const u = res.user;
          const user: User = {
            public_id: u.public_id,
            name: u.full_name,
            email: u.email,
            username: u.username,
            role: u.role,
            mobile: u.mobile,
          };
          this._user.set(user);
          this.router.navigate(['/dashboard']);
        }),
        catchError((err) => {
          return throwError(() => err);
        }),
        finalize(() => this._loading.set(false)),
      );
  }

  refreshToken(): Observable<RefreshResponse> {
    this._restoring.set(true);
    return this.http
      .post<RefreshResponse>(`${API_BASE}/refresh`, {}, { withCredentials: true })
      .pipe(
        tap((res) => {
          this._token.set(res.access_token);
        }),
        catchError((err) => {
          this.clearSession();
          return throwError(() => err);
        }),
        finalize(() => this._restoring.set(false)),
      );
  }

  signup(data: {
    full_name: string;
    email: string;
    password: string;
  }): Observable<LoginResponse> {
    this._loading.set(true);
    return this.http
      .post<LoginResponse>(`${API_BASE}/signup`, data)
      .pipe(
        tap((res) => {
          this._token.set(res.access_token);
          const u = res.user;
          const user: User = {
            public_id: u.public_id,
            name: u.full_name,
            email: u.email,
            username: u.username,
            role: u.role,
            mobile: u.mobile,
          };
          this._user.set(user);
          this.router.navigate(['/dashboard']);
        }),
        catchError((err) => {
          return throwError(() => err);
        }),
        finalize(() => this._loading.set(false)),
      );
  }

  forgotPassword(email: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${API_BASE}/forgot-password`, { email });
  }

  resetPassword(token: string, password: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${API_BASE}/reset-password`, {
      token,
      new_password: password,
      confirm_password: password,
    });
  }

  logout(): void {
    this.http.post(`${API_BASE}/logout`, {}, { withCredentials: true }).subscribe({
      next: () => {},
      error: () => {},
      complete: () => {},
    });
    this.clearSession();
  }

  clearSession(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    this._token.set(null);
    this._user.set(null);
    this.router.navigate(['/login']);
  }
}
