import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { LayoutStateService } from '../core/services/layout-state.service';
import { MarketDataService } from '../shared/services/market-data';

@Component({
  selector: 'app-quick-actions',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="ae-quick-actions" [class.panel-open]="layout.rightPanelOpen()">
      <button
        class="ae-fab ae-fab-primary"
        type="button"
        title="Live updates"
        (click)="toggleLiveUpdates()"
        [class.pulse]="flashUpdates"
        [class.wiggle]="flashUpdates"
        [attr.aria-pressed]="layout.rightPanelOpen()"
      >
        <i class="fa-solid fa-bell"></i>
        <span class="ae-fab-count">{{ notificationCount }}</span>
        <span class="ae-fab-dot" *ngIf="flashUpdates"></span>
      </button>

      <button class="ae-fab ae-fab-secondary ae-chat-hidden" type="button" disabled aria-disabled="true" title="Chat coming soon">
        <i class="fa-regular fa-comments"></i>
      </button>
    </div>
  `,
  styles: [`
    .ae-quick-actions {
      position: fixed;
      right: 14px;
      bottom: 14px;
      z-index: 1046;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 0;
      border-radius: 0;
      background: transparent;
      border: 0;
      box-shadow: none;
      backdrop-filter: none;
      transition: right 180ms ease, transform 180ms ease, opacity 180ms ease;
    }

    .ae-quick-actions.panel-open {
      right: calc(14px + min(300px, 92vw) + 10px);
    }

    .ae-fab {
      width: 38px;
      height: 38px;
      border-radius: 11px;
      border: 1px solid #dbe3ef;
      background: #fff;
      display: grid;
      place-items: center;
      box-shadow: none;
      position: relative;
    }

    .ae-fab i {
      font-size: 1rem;
    }

    .ae-fab-secondary {
      color: #94a3b8;
      opacity: 0.68;
      cursor: not-allowed;
    }

    .ae-chat-hidden {
      display: none;
    }

    .ae-fab-primary {
      color: #fff;
      background: var(--ae-blue);
      border-color: var(--ae-blue);
    }

    .ae-fab-primary.pulse {
      animation: pulseFlash 1.1s ease-in-out 2;
    }

    .ae-fab-primary.wiggle {
      animation: wiggleFlash 520ms ease-in-out 2;
      transform-origin: 50% 40%;
    }

    .ae-fab-count {
      position: absolute;
      top: -4px;
      right: -4px;
      min-width: 15px;
      height: 15px;
      padding: 0 4px;
      border-radius: 999px;
      background: #0f172a;
      color: #fff;
      font-size: 0.58rem;
      font-weight: 900;
      line-height: 15px;
      text-align: center;
      box-shadow: 0 0 0 2px #fff;
    }

    .ae-fab-dot {
      position: absolute;
      top: 4px;
      right: 4px;
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #ef4444;
      box-shadow: 0 0 0 6px rgba(239, 68, 68, 0.12);
    }

    @keyframes pulseFlash {
      0% { transform: scale(1); box-shadow: 0 10px 28px rgba(15, 23, 42, 0.08); }
      50% { transform: scale(1.04); box-shadow: 0 0 0 8px rgba(0, 109, 255, 0.08), 0 10px 28px rgba(15, 23, 42, 0.08); }
      100% { transform: scale(1); box-shadow: 0 10px 28px rgba(15, 23, 42, 0.08); }
    }

    @keyframes wiggleFlash {
      0%, 100% { transform: rotate(0deg) translateY(0); }
      20% { transform: rotate(-7deg) translateY(-1px); }
      40% { transform: rotate(7deg) translateY(0); }
      60% { transform: rotate(-4deg) translateY(-1px); }
      80% { transform: rotate(4deg) translateY(0); }
    }

    @media (max-width: 991px) {
      .ae-quick-actions {
        right: 12px;
        bottom: 12px;
        gap: 7px;
        padding: 7px 8px;
      }

      .ae-quick-actions.panel-open {
        right: calc(12px + min(300px, 92vw) + 8px);
      }
    }
  `],
})
export class QuickActionsComponent {
  readonly layout = inject(LayoutStateService);
  private readonly marketData = inject(MarketDataService);
  private readonly destroyRef = inject(DestroyRef);
  flashUpdates = false;
  notificationCount = 12;
  private flashTimer: ReturnType<typeof setTimeout> | undefined;
  private pingTimer: ReturnType<typeof setInterval> | undefined;

  constructor() {
    this.marketData.marketData$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.triggerFlash());
    this.pingTimer = setInterval(() => this.triggerFlash(), 30000);
    this.destroyRef.onDestroy(() => {
      if (this.pingTimer) clearInterval(this.pingTimer);
      if (this.flashTimer) clearTimeout(this.flashTimer);
    });
  }

  toggleLiveUpdates(): void {
    this.layout.toggleRightPanel();
    this.flashUpdates = false;
    if (this.flashTimer) {
      clearTimeout(this.flashTimer);
      this.flashTimer = undefined;
    }
  }

  private triggerFlash(): void {
    this.flashUpdates = true;
    this.notificationCount = Math.min(this.notificationCount + 1, 99);
    if (this.flashTimer) clearTimeout(this.flashTimer);
    this.flashTimer = setTimeout(() => {
      this.flashUpdates = false;
      this.flashTimer = undefined;
    }, 2200);
  }
}
