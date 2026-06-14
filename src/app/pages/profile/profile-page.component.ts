import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../shared/services/auth';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-profile-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="ae-page">
      <div class="ae-section-title">
        <div>
          <p class="ae-eyebrow">Profile</p>
          <h3>Account and preferences</h3>
          <p class="ae-muted">Manage the active user profile and security context.</p>
        </div>
      </div>

      @if (auth.user(); as user) {
        <div class="row g-3">
          <div class="col-md-4">
            <div class="ae-card text-center h-100">
              <div class="mx-auto mb-3 d-grid place-items-center" style="width: 84px; height: 84px; border-radius: 50%; background: var(--ae-navy); color: #fff; font-weight: 800; font-size: 28px;">
                {{ (user.name.charAt(0) || 'U').toUpperCase() }}
              </div>
              <h3 class="h5 mb-1">{{ user.name }}</h3>
              <p class="ae-muted mb-1">{{ user.email }}</p>
              <p class="text-muted small mb-0">@{{ user.username }}</p>
            </div>
          </div>

          <div class="col-md-8">
            <div class="ae-card">
              <h3 class="h5 mb-3">Account details</h3>
              <div class="row g-3">
                <div class="col-md-6">
                  <label class="form-label">Full name</label>
                  <input class="form-control" [value]="user.name" />
                </div>
                <div class="col-md-6">
                  <label class="form-label">Username</label>
                  <input class="form-control" [value]="user.username" />
                </div>
                <div class="col-md-6">
                  <label class="form-label">Public ID</label>
                  <input class="form-control" [value]="user.public_id" readonly />
                </div>
                <div class="col-md-6">
                  <label class="form-label">Email</label>
                  <input class="form-control" [value]="user.email" />
                </div>
                <div class="col-md-6">
                  <label class="form-label">Mobile</label>
                  <input class="form-control" [value]="user.mobile || ''" />
                </div>
              </div>
              <div class="mt-3 d-flex gap-2">
                <button class="btn ae-btn-primary" type="button" (click)="save()">Save changes</button>
                <button class="btn btn-outline-secondary" type="button" (click)="auth.logout()">Sign out</button>
              </div>
            </div>
          </div>
        </div>
      }
    </section>
  `,
})
export class ProfilePageComponent {
  readonly auth = inject(AuthService);
  private readonly toast = inject(ToastrService);

  save(): void {
    this.toast.success('Profile changes are ready for API wiring');
  }
}
