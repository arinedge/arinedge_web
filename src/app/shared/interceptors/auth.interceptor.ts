import {
  HttpInterceptorFn,
  HttpRequest,
  HttpErrorResponse,
  HttpHandlerFn,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import {
  BehaviorSubject,
  catchError,
  filter,
  finalize,
  switchMap,
  throwError,
  Observable,
} from 'rxjs';
import { AuthService } from '../services/auth';
import { ToastService } from '../services/toast.service';

let isRefreshing = false;
const refreshSubject = new BehaviorSubject<string | null>(null);

function isAuthUrl(url: string): boolean {
  const authPaths = [
    '/auth/login',
    '/auth/signup',
    '/auth/refresh',
    '/auth/forgot-password',
    '/auth/reset-password',
  ];
  return authPaths.some((p) => url.includes(p));
}

function addToken(req: HttpRequest<unknown>, token: string): HttpRequest<unknown> {
  return req.clone({
    setHeaders: { Authorization: `Bearer ${token}` },
    withCredentials: true,
  });
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const toast = inject(ToastService);

  const token = auth.getToken();

  // Attach token and withCredentials to non-auth requests
  let authReq = req.clone({ withCredentials: true });
  if (token && !isAuthUrl(req.url)) {
    authReq = addToken(authReq, token);
  }

  return next(authReq).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status === 401 && !isAuthUrl(req.url)) {
        if (!isRefreshing) {
          isRefreshing = true;
          refreshSubject.next(null);

          return auth.refreshToken().pipe(
            switchMap((res) => {
              isRefreshing = false;
              refreshSubject.next(res.access_token);
              const retryReq = addToken(req.clone(), res.access_token);
              return next(retryReq);
            }),
            catchError((refreshErr) => {
              isRefreshing = false;
              refreshSubject.next(null);
              auth.clearSession();
              toast.warn('Session expired. Please sign in again.');
              router.navigate(['/login']);
              return throwError(() => refreshErr);
            }),
            finalize(() => {
              isRefreshing = false;
            }),
          );
        } else {
          // Another request is already refreshing — wait for it
          return refreshSubject.pipe(
            filter((newToken) => newToken !== null),
            switchMap((newToken) => {
              const retryReq = addToken(req.clone(), newToken!);
              return next(retryReq);
            }),
          );
        }
      }

      return throwError(() => err);
    }),
  );
};
