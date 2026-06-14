import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../shared/services/auth';
import { ToastrService } from 'ngx-toastr';

type AuthMode = 'login' | 'signup' | 'forgot' | 'reset';

@Component({
  selector: 'app-auth-page',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <section class="ae-auth-page">
      <div class="ae-auth-ambient" aria-hidden="true">
        <span class="dot dot-1"></span>
        <span class="dot dot-2"></span>
        <span class="dot dot-3"></span>
        <span class="dot dot-4"></span>
        <span class="dot dot-5"></span>
      </div>
      <div class="ae-auth-shell">
        <div class="ae-auth-brand">
          <div class="ae-auth-logo-frame">
            <img src="/assets/logo/arinedge-favicon-dark.png" alt="ArinEdge">
          </div>
          <p class="ae-auth-kicker">ARINEDGE</p>
          <h1>Market Intelligence for India</h1>
          <p class="ae-auth-subtitle">
            Connect events, anomalies, options, and risk into one intelligence layer.
          </p>
        </div>

        @if (isLogin) {
          <div class="ae-auth-grid">
            <div class="ae-auth-card ae-auth-card-intro">
              <p class="ae-eyebrow mb-2">Why ArinEdge</p>
              <h2>Market intelligence, not trading noise.</h2>
                <p class="ae-muted ae-auth-copy">
                ArinEdge connects event chains, anomaly detection, risk context, options intelligence, and evidence verification for Indian markets.
              </p>

              <div class="ae-feature-grid">
                @for (item of leftCards; track item.title) {
                  <div class="ae-feature-tile">
                    <span class="ae-feature-icon"><i [class]="item.icon"></i></span>
                    <div>
                      <h3>{{ item.title }}</h3>
                      <p>{{ item.description }}</p>
                    </div>
                  </div>
                }
              </div>
            </div>

            <div class="ae-auth-card ae-auth-card-form">
              <p class="ae-eyebrow">Sign in</p>
              <h2>Welcome back</h2>
              <p class="ae-auth-copy ae-muted">Sign in to continue to your ArinEdge workspace.</p>

              <form class="ae-auth-form" (ngSubmit)="submit()">
                <div class="ae-field" *ngIf="isSignup">
                  <label class="ae-label">Full name</label>
                  <input class="ae-input" [(ngModel)]="fullName" name="fullName" type="text" autocomplete="name" />
                </div>
                <div class="ae-field">
                  <label class="ae-label">Email</label>
                  <input class="ae-input" type="email" [(ngModel)]="email" name="email" autocomplete="email" placeholder="you@example.com" />
                </div>
                <div class="ae-field">
                  <label class="ae-label">Password</label>
                  <input class="ae-input" type="password" [(ngModel)]="password" name="password" autocomplete="current-password" placeholder="Enter your password" />
                </div>
                <div class="ae-field" *ngIf="isSignup">
                  <label class="ae-label">Confirm password</label>
                  <input class="ae-input" type="password" [(ngModel)]="confirmPassword" name="confirmPassword" autocomplete="new-password" placeholder="Re-enter password" />
                </div>

                <div class="ae-form-links">
                  <a routerLink="/forgot-password" *ngIf="isLogin">Forgot password?</a>
                  <a routerLink="/signup" *ngIf="!isSignup">Create account</a>
                  <a routerLink="/login" *ngIf="!isLogin">Use login</a>
                </div>

                <button class="ae-submit-btn" type="submit">{{ cta }}</button>

                <div class="ae-sso-stack">
                  <button type="button" class="ae-sso-btn" (click)="comingSoon('Google')">
                    <i class="fa-brands fa-google"></i>
                    Continue with Google
                  </button>
                  <button type="button" class="ae-sso-btn" (click)="comingSoon('Microsoft')">
                    <i class="fa-brands fa-microsoft"></i>
                    Continue with Microsoft
                  </button>
                </div>
              </form>

              <form class="ae-auth-form" (ngSubmit)="sendLink()" *ngIf="isForgot">
                <div class="ae-field">
                  <label class="ae-label">Email</label>
                  <input class="ae-input" type="email" [(ngModel)]="email" name="email" autocomplete="email" placeholder="you@example.com" />
                </div>
                <button class="ae-submit-btn" type="submit">Send reset link</button>
                <div class="ae-form-links">
                  <a routerLink="/login">Back to sign in</a>
                </div>
              </form>

              <form class="ae-auth-form" (ngSubmit)="reset()" *ngIf="isReset">
                <div class="ae-field">
                  <label class="ae-label">Reset token</label>
                  <input class="ae-input" [(ngModel)]="token" name="token" placeholder="Paste token from email" />
                </div>
                <div class="ae-field">
                  <label class="ae-label">New password</label>
                  <input class="ae-input" type="password" [(ngModel)]="password" name="newPassword" autocomplete="new-password" placeholder="Create a new password" />
                </div>
                <button class="ae-submit-btn" type="submit">Update password</button>
                <div class="ae-form-links">
                  <a routerLink="/login">Back to sign in</a>
                </div>
              </form>
            </div>
          </div>
        } @else {
          <div class="ae-auth-grid ae-auth-grid-single">
            <div class="ae-auth-card ae-auth-card-form">
              <p class="ae-eyebrow">{{ eyebrow }}</p>
              <h2>{{ title }}</h2>
              <p class="ae-auth-copy ae-muted">
                {{ mode === 'signup' ? 'Create your workspace and start tracking market intelligence.' : mode === 'forgot' ? 'Recover access to your ArinEdge workspace.' : 'Set a new password for your account.' }}
              </p>

              <form class="ae-auth-form" (ngSubmit)="submit()">
                <div class="ae-field" *ngIf="isSignup">
                  <label class="ae-label">Full name</label>
                  <input class="ae-input" [(ngModel)]="fullName" name="fullName" type="text" autocomplete="name" />
                </div>
                <div class="ae-field">
                  <label class="ae-label">Email</label>
                  <input class="ae-input" type="email" [(ngModel)]="email" name="email" autocomplete="email" placeholder="you@example.com" />
                </div>
                <div class="ae-field">
                  <label class="ae-label">Password</label>
                  <input class="ae-input" type="password" [(ngModel)]="password" name="password" autocomplete="current-password" placeholder="Enter your password" />
                </div>
                <div class="ae-field" *ngIf="isSignup">
                  <label class="ae-label">Confirm password</label>
                  <input class="ae-input" type="password" [(ngModel)]="confirmPassword" name="confirmPassword" autocomplete="new-password" placeholder="Re-enter password" />
                </div>
                <div class="ae-form-links">
                  <a routerLink="/forgot-password" *ngIf="isLogin">Forgot password?</a>
                  <a routerLink="/signup" *ngIf="!isSignup">Create account</a>
                  <a routerLink="/login" *ngIf="!isLogin">Use login</a>
                </div>
                <button class="ae-submit-btn" type="submit">{{ cta }}</button>
              </form>

              <form class="ae-auth-form" (ngSubmit)="sendLink()" *ngIf="isForgot">
                <div class="ae-field">
                  <label class="ae-label">Email</label>
                  <input class="ae-input" type="email" [(ngModel)]="email" name="email" autocomplete="email" placeholder="you@example.com" />
                </div>
                <button class="ae-submit-btn" type="submit">Send reset link</button>
                <div class="ae-form-links">
                  <a routerLink="/login">Back to sign in</a>
                </div>
              </form>

              <form class="ae-auth-form" (ngSubmit)="reset()" *ngIf="isReset">
                <div class="ae-field">
                  <label class="ae-label">Reset token</label>
                  <input class="ae-input" [(ngModel)]="token" name="token" placeholder="Paste token from email" />
                </div>
                <div class="ae-field">
                  <label class="ae-label">New password</label>
                  <input class="ae-input" type="password" [(ngModel)]="password" name="newPassword" autocomplete="new-password" placeholder="Create a new password" />
                </div>
                <button class="ae-submit-btn" type="submit">Update password</button>
                <div class="ae-form-links">
                  <a routerLink="/login">Back to sign in</a>
                </div>
              </form>
            </div>
          </div>
        }

        <footer class="ae-auth-footer">
          <div>© 2026 ArinEdge. Market intelligence for Indian markets.</div>
          <div class="ae-auth-footer-links">
            <a href="#">Privacy</a>
            <a href="#">Terms</a>
            <a href="#">Contact</a>
          </div>
        </footer>
      </div>
    </section>
  `,
  styles: [`
    .ae-auth-page {
      position: relative;
      min-height: 100vh;
      padding: 48px 20px 28px;
      display: grid;
      place-items: center;
      background:
        radial-gradient(circle at 50% 18%, rgba(0, 109, 255, 0.08), transparent 28%),
        radial-gradient(circle at 20% 22%, rgba(3, 19, 38, 0.05), transparent 18%),
        #f6f8fb;
      overflow: hidden;
    }

    .ae-auth-ambient {
      position: absolute;
      inset: 0;
      pointer-events: none;
      overflow: hidden;
    }

    .ae-auth-ambient .dot {
      position: absolute;
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: rgba(0, 109, 255, 0.18);
      box-shadow: 0 0 0 8px rgba(0, 109, 255, 0.03);
      animation: drift 18s linear infinite;
    }

    .ae-auth-ambient .dot-1 { top: 14%; left: 16%; animation-duration: 18s; }
    .ae-auth-ambient .dot-2 { top: 22%; right: 18%; animation-duration: 22s; width: 10px; height: 10px; }
    .ae-auth-ambient .dot-3 { bottom: 18%; left: 22%; animation-duration: 20s; }
    .ae-auth-ambient .dot-4 { bottom: 26%; right: 15%; animation-duration: 24s; width: 7px; height: 7px; }
    .ae-auth-ambient .dot-5 { top: 46%; left: 8%; animation-duration: 26s; width: 6px; height: 6px; }

    .ae-auth-shell {
      position: relative;
      z-index: 1;
      width: min(1080px, 100%);
      display: grid;
      gap: 22px;
    }

    .ae-auth-brand {
      display: grid;
      justify-items: center;
      text-align: center;
      gap: 8px;
      padding: 2px 0 8px;
    }

    .ae-auth-logo-frame {
      width: 56px;
      height: 56px;
      border-radius: 18px;
      background: #fff;
      border: 1px solid #dfe7f2;
      box-shadow: 0 18px 46px rgba(15, 23, 42, 0.08);
      display: grid;
      place-items: center;
      overflow: hidden;
    }

    .ae-auth-logo-frame img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .ae-auth-kicker {
      margin: 4px 0 0;
      color: var(--ae-blue);
      font-size: 11px;
      font-weight: 900;
      letter-spacing: 0.24em;
    }

    .ae-auth-brand h1 {
      margin: 0;
      color: var(--ae-navy);
      font-size: clamp(1.6rem, 1.1rem + 1.6vw, 2.45rem);
      font-weight: 900;
      letter-spacing: -0.04em;
      line-height: 1.08;
    }

    .ae-auth-subtitle {
      margin: 0;
      max-width: 720px;
      color: var(--ae-muted);
      font-size: 0.975rem;
      line-height: 1.5;
    }

    .ae-auth-grid {
      display: grid;
      grid-template-columns: 1.05fr 0.95fr;
      gap: 18px;
      align-items: stretch;
    }

    .ae-auth-grid-single {
      grid-template-columns: minmax(0, 1fr);
      justify-content: center;
    }

    .ae-auth-card {
      background: #fff;
      border: 1px solid #dfe7f2;
      border-radius: 24px;
      box-shadow: 0 20px 60px rgba(15, 23, 42, 0.08);
      padding: 32px;
      display: grid;
      align-content: start;
    }

    .ae-auth-card-intro {
      gap: 18px;
    }

    .ae-auth-card h2 {
      margin: 0;
      color: var(--ae-navy);
      font-size: clamp(1.45rem, 1.15rem + 1vw, 2.05rem);
      font-weight: 900;
      letter-spacing: -0.035em;
      line-height: 1.12;
    }

    .ae-auth-copy {
      margin: 0;
      font-size: 0.95rem;
      line-height: 1.55;
    }

    .ae-feature-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }

    .ae-feature-tile {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      padding: 14px;
      border-radius: 18px;
      border: 1px solid #e8eef6;
      background: #fbfdff;
    }

    .ae-feature-icon {
      width: 34px;
      height: 34px;
      flex: 0 0 auto;
      border-radius: 11px;
      background: #eaf2ff;
      color: var(--ae-blue);
      display: grid;
      place-items: center;
      font-size: 15px;
    }

    .ae-feature-tile h3 {
      margin: 0 0 4px;
      color: var(--ae-navy);
      font-size: 0.98rem;
      font-weight: 800;
      line-height: 1.2;
    }

    .ae-feature-tile p {
      margin: 0;
      color: var(--ae-muted);
      font-size: 0.89rem;
      line-height: 1.45;
    }

    .ae-auth-form {
      display: grid;
      gap: 14px;
      margin-top: 8px;
    }

    .ae-field {
      display: grid;
      gap: 6px;
    }

    .ae-label {
      color: #64748b;
      font-size: 0.72rem;
      font-weight: 900;
      letter-spacing: 0.14em;
      text-transform: uppercase;
    }

    .ae-input {
      width: 100%;
      height: 48px;
      padding: 0 14px;
      border-radius: 12px;
      border: 1px solid #dbe3ef;
      background: #fff;
      color: var(--ae-text);
      font-size: 0.95rem;
      outline: none;
      transition: border-color 160ms ease, box-shadow 160ms ease, background-color 160ms ease;
    }

    .ae-input::placeholder {
      color: #94a3b8;
    }

    .ae-input:focus {
      border-color: rgba(0, 109, 255, 0.75);
      box-shadow: 0 0 0 4px rgba(0, 109, 255, 0.11);
    }

    .ae-form-links {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      align-items: center;
      flex-wrap: wrap;
      margin-top: -2px;
      font-size: 0.88rem;
    }

    .ae-form-links a {
      color: var(--ae-blue);
      font-weight: 700;
    }

    .ae-submit-btn {
      width: 100%;
      height: 48px;
      border: 0;
      border-radius: 12px;
      background: var(--ae-blue);
      color: #fff;
      font-size: 0.95rem;
      font-weight: 700;
      letter-spacing: -0.01em;
      transition: background-color 160ms ease, transform 160ms ease, box-shadow 160ms ease;
      box-shadow: 0 12px 28px rgba(0, 109, 255, 0.18);
    }

    .ae-submit-btn:hover {
      background: #005be0;
      transform: translateY(-1px);
    }

    .ae-sso-stack {
      display: grid;
      gap: 10px;
      margin-top: 2px;
    }

    .ae-sso-btn {
      width: 100%;
      height: 46px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      border-radius: 12px;
      border: 1px solid #dbe3ef;
      background: #fff;
      color: var(--ae-navy);
      font-size: 0.92rem;
      font-weight: 700;
      transition: background-color 160ms ease, border-color 160ms ease, transform 160ms ease;
    }

    .ae-sso-btn:hover {
      background: #f8fbff;
      border-color: #cfd9e7;
      transform: translateY(-1px);
    }

    .ae-sso-btn i {
      font-size: 1rem;
      color: var(--ae-blue);
    }

    .ae-auth-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
      color: #6b7280;
      font-size: 0.82rem;
      padding: 0 4px;
      margin-top: 4px;
    }

    .ae-auth-footer-links {
      display: flex;
      gap: 16px;
      flex-wrap: wrap;
    }

    .ae-auth-footer a {
      color: #64748b;
      font-weight: 700;
    }

    @keyframes drift {
      0% { transform: translate3d(0, 0, 0); opacity: 0.35; }
      25% { transform: translate3d(18px, -10px, 0); opacity: 0.55; }
      50% { transform: translate3d(8px, 14px, 0); opacity: 0.4; }
      75% { transform: translate3d(-14px, 8px, 0); opacity: 0.55; }
      100% { transform: translate3d(0, 0, 0); opacity: 0.35; }
    }

    @media (max-width: 992px) {
      .ae-auth-grid {
        grid-template-columns: 1fr;
      }

      .ae-auth-card {
        padding: 28px;
      }
    }

    @media (max-width: 640px) {
      .ae-auth-page {
        padding: 20px 14px 18px;
      }

      .ae-auth-shell {
        gap: 16px;
      }

      .ae-auth-brand h1 {
        font-size: 1.6rem;
      }

      .ae-auth-subtitle {
        font-size: 0.92rem;
      }

      .ae-auth-card {
        padding: 22px;
        border-radius: 22px;
      }

      .ae-feature-grid {
        grid-template-columns: 1fr;
      }

      .ae-auth-footer {
        justify-content: center;
        text-align: center;
      }
    }
  `],
})
export class AuthPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);
  private readonly toastr = inject(ToastrService);

  readonly leftCards = [
    { icon: 'fa-solid fa-link', title: 'Event chains', description: 'Connect news to entities, sectors, and market impact.' },
    { icon: 'fa-solid fa-bolt', title: 'Anomalies', description: 'Surface unusual market structure before it becomes obvious.' },
    { icon: 'fa-solid fa-shield-halved', title: 'Risk context', description: 'Explain what can go wrong, not just what moved.' },
    { icon: 'fa-solid fa-chart-simple', title: 'Options intelligence', description: 'Translate derivatives structure into readable signals.' },
  ];

  readonly mode: AuthMode;
  readonly eyebrow: string;
  readonly title: string;
  readonly cta: string;
  readonly isLogin: boolean;
  readonly isSignup: boolean;
  readonly isForgot: boolean;
  readonly isReset: boolean;

  email = '';
  password = '';
  confirmPassword = '';
  fullName = '';
  token = '';

  constructor() {
    this.mode = (this.route.snapshot.data['mode'] || 'login') as AuthMode;
    this.isLogin = this.mode === 'login';
    this.isSignup = this.mode === 'signup';
    this.isForgot = this.mode === 'forgot';
    this.isReset = this.mode === 'reset';
    this.eyebrow = this.mode === 'signup' ? 'Create account' : this.mode === 'forgot' ? 'Reset access' : this.mode === 'reset' ? 'Set new password' : 'Sign in';
    this.title = this.mode === 'signup' ? 'Join ArinEdge' : this.mode === 'forgot' ? 'Recover access' : this.mode === 'reset' ? 'Update password' : 'Welcome back';
    this.cta = this.mode === 'signup' ? 'Create account' : 'Sign in';
  }

  submit(): void {
    if (this.mode === 'signup') {
      if (!this.fullName || !this.email || !this.password) return;
      if (this.password !== this.confirmPassword) {
        this.toastr.error('Passwords do not match');
        return;
      }
      this.auth.signup({ full_name: this.fullName, email: this.email, password: this.password }).subscribe({
        next: () => this.toastr.success('Account created'),
        error: () => this.toastr.error('Signup failed'),
      });
      return;
    }

    this.auth.login(this.email, this.password).subscribe({
      next: () => this.toastr.success('Signed in'),
      error: () => this.toastr.error('Login failed'),
    });
  }

  sendLink(): void {
    this.auth.forgotPassword(this.email).subscribe({
      next: () => this.toastr.success('Reset link sent'),
      error: () => this.toastr.error('Could not send reset link'),
    });
  }

  reset(): void {
    this.auth.resetPassword(this.token, this.password).subscribe({
      next: () => this.toastr.success('Password updated'),
      error: () => this.toastr.error('Password reset failed'),
    });
  }

  comingSoon(provider: string): void {
    this.toastr.info(`${provider} sign-in is coming soon.`);
  }
}
