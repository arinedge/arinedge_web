import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { LayoutStateService } from '../core/services/layout-state.service';

interface LiveUpdateItem {
  title: string;
  detail: string;
  tone: 'success' | 'warning' | 'info' | 'danger';
  time: string;
}

@Component({
  selector: 'app-live-updates-panel',
  standalone: true,
  imports: [CommonModule],
  template: `
    <aside class="ae-live-panel" [class.open]="layout.rightPanelOpen()">
      <div class="ae-live-head">
        <div>
          <p class="ae-eyebrow mb-1">Live updates</p>
          <h3 class="h2">Realtime watchlist</h3>
        </div>
        <button type="button" class="ae-icon-btn" (click)="layout.closeRightPanel()" aria-label="Close live updates">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <div class="ae-live-summary">
        <span class="ae-live-dot"></span>
        <div>
          <strong>Market signal stream</strong>
          <p>Open events, price action, and policy headlines in one place.</p>
        </div>
      </div>

      <div class="ae-live-list">
        @for (item of items; track item.title) {
          <article class="ae-live-item" [class.success]="item.tone === 'success'" [class.warning]="item.tone === 'warning'" [class.info]="item.tone === 'info'" [class.danger]="item.tone === 'danger'">
            <div class="ae-live-item-top">
              <strong>{{ item.title }}</strong>
              <span>{{ item.time }}</span>
            </div>
            <p>{{ item.detail }}</p>
          </article>
        }
      </div>
    </aside>
  `,
  styles: [`
    .ae-live-panel {
      position: fixed;
      top: 0;
      right: 0;
      bottom: 0;
      width: min(300px, 92vw);
      background: #fff;
      border-left: 1px solid #e5e7eb;
      box-shadow: -18px 0 48px rgba(15, 23, 42, 0.08);
      padding: 12px;
      transform: translateX(100%);
      transition: transform 180ms ease;
      z-index: 1045;
      display: grid;
      grid-template-rows: auto auto 1fr;
      gap: 14px;
      overflow: hidden;
    }

    .ae-live-panel.open {
      transform: translateX(0);
    }

    .ae-live-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 10px;
    }

    .ae-live-head h3 {
      margin: 0;
      color: var(--ae-navy);
      font-size: 0.98rem;
      font-weight: 900;
      letter-spacing: -0.03em;
    }

    .ae-live-summary {
      display: flex;
      gap: 10px;
      padding: 10px;
      border-radius: 12px;
      background: #f8fbff;
      border: 1px solid #e2e8f0;
      align-items: flex-start;
    }

    .ae-live-dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: var(--ae-blue);
      margin-top: 5px;
      box-shadow: 0 0 0 8px rgba(0, 109, 255, 0.08);
    }

    .ae-live-summary strong {
      display: block;
      color: var(--ae-navy);
      font-size: 0.88rem;
      margin-bottom: 2px;
    }

    .ae-live-summary p {
      margin: 0;
      color: var(--ae-muted);
      font-size: 0.79rem;
      line-height: 1.4;
    }

    .ae-live-list {
      overflow: auto;
      display: grid;
      gap: 10px;
      padding-right: 4px;
      align-content: start;
    }

    .ae-live-list::-webkit-scrollbar {
      width: 4px;
    }

    .ae-live-list::-webkit-scrollbar-thumb {
      background: rgba(148, 163, 184, 0.55);
      border-radius: 999px;
    }

    .ae-live-item {
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 10px;
      background: #fff;
      display: grid;
      gap: 6px;
      height: auto;
      align-self: start;
    }

    .ae-live-item.success { border-left: 3px solid var(--ae-green); }
    .ae-live-item.warning { border-left: 3px solid var(--ae-orange); }
    .ae-live-item.info { border-left: 3px solid var(--ae-blue); }
    .ae-live-item.danger { border-left: 3px solid var(--ae-red); }

    .ae-live-item-top {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      align-items: baseline;
      margin-bottom: 4px;
    }

    .ae-live-item-top strong {
      color: var(--ae-navy);
      font-size: 0.84rem;
      font-weight: 850;
    }

    .ae-live-item-top span {
      color: var(--ae-muted);
      font-size: 0.7rem;
      white-space: nowrap;
    }

    .ae-live-item p {
      margin: 0;
      color: var(--ae-muted);
      font-size: 0.79rem;
      line-height: 1.45;
    }
  `],
})
export class LiveUpdatesPanelComponent {
  readonly layout = inject(LayoutStateService);

  readonly items: LiveUpdateItem[] = [
    { title: 'SBIN crossed 20 EMA', detail: 'Price reclaimed the short-term trend line on rising volume.', tone: 'success', time: '9:42 AM' },
    { title: 'RBI rate-cut talk', detail: 'Policy watchers are pricing a small cut in the next review cycle.', tone: 'warning', time: '9:31 AM' },
    { title: 'Bank Nifty breadth', detail: 'Leadership narrowed to majors as intraday momentum cooled.', tone: 'info', time: '9:18 AM' },
    { title: 'Oil headline risk', detail: 'Energy names may react if crude holds the higher band.', tone: 'danger', time: '9:06 AM' },
  ];
}
