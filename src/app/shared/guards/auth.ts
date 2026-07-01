import { Injectable, inject } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';
import { Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { AuthService } from '../services/auth';

@Injectable({
  providedIn: 'root',
})
export class AuthGuard implements CanActivate {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  canActivate(): Observable<boolean | UrlTree> {
    return this.authService.ensureAuthenticated().pipe(
      map((valid) => {
        if (valid) {
          return true;
        }
        return this.router.parseUrl('/login');
      }),
      catchError(() => of(this.router.parseUrl('/login'))),
    );
  }
}
