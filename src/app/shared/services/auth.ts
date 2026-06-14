import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, catchError, tap, throwError, finalize } from 'rxjs';
import { environment } from '../../../environments/environment';

interface ApiUser {
  id: string;
  public_id: string;
  username: string;
  full_name: string;
  email: string;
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

interface User {
  public_id: string;
  name: string;
  email: string;
  username: string;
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
  private readonly _token = signal<string | null>(localStorage.getItem('token'));
  private readonly _loading = signal(false);

  readonly user = this._user.asReadonly();
  readonly isAuthenticated = computed(() => !!this._token());
  readonly loading = this._loading.asReadonly();

  constructor() {
    const stored = localStorage.getItem('user');
    if (stored) {
      try { this._user.set(JSON.parse(stored)); } catch {}
    }
    if (this._token()) {
      this.fetchProfile();
    }
  }

  fetchProfile(): void {
    this.http.get<{ user: ApiUser }>(`${API_BASE}/me`).subscribe({
      next: (res) => {
        const u = res.user;
        const user: User = {
          public_id: u.public_id,
          name: u.full_name,
          email: u.email,
          username: u.username,
          mobile: u.mobile,
        };
        localStorage.setItem('user', JSON.stringify(user));
        this._user.set(user);
      },
      error: () => {
        this.logout();
      },
    });
  }

  login(email: string, password: string): Observable<LoginResponse> {
    this._loading.set(true);
    return this.http
      .post<LoginResponse>(`${API_BASE}/login`, { email, password })
      .pipe(
        tap((res) => {
          localStorage.setItem('token', res.access_token);
          this._token.set(res.access_token);
          const u = res.user;
          const user: User = {
            public_id: u.public_id,
            name: u.full_name,
            email: u.email,
            username: u.username,
            mobile: u.mobile,
          };
          localStorage.setItem('user', JSON.stringify(user));
          this._user.set(user);
          this.router.navigate(['/dashboard']);
        }),
        catchError((err) => {
          return throwError(() => err);
        }),
        finalize(() => this._loading.set(false))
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
          localStorage.setItem('token', res.access_token);
          this._token.set(res.access_token);
          const u = res.user;
          const user: User = {
            public_id: u.public_id,
            name: u.full_name,
            email: u.email,
            username: u.username,
            mobile: u.mobile,
          };
          localStorage.setItem('user', JSON.stringify(user));
          this._user.set(user);
          this.router.navigate(['/dashboard']);
        }),
        catchError((err) => {
          return throwError(() => err);
        }),
        finalize(() => this._loading.set(false))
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
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    this._token.set(null);
    this._user.set(null);
    this.router.navigate(['/login']);
  }
}
