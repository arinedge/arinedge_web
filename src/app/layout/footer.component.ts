import { Component } from '@angular/core';

@Component({
  selector: 'app-footer',
  standalone: true,
  template: `
    <footer class="ae-footer">
      <span>ArinEdge</span>
      <span>Intelligence Behind Market Moves</span>
      <span>Built for market intelligence workflows</span>
    </footer>
  `,
  styles: [`
    .ae-footer {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px 12px;
      padding: 12px 16px;
      margin-top: 16px;
      border-top: 1px solid #e5e7eb;
      color: #64748b;
      font-size: 11px;
      line-height: 1.2;
      background: rgba(255, 255, 255, 0.72);
    }

    .ae-footer span:first-child {
      color: var(--ae-navy);
      font-weight: 800;
      letter-spacing: -0.01em;
    }

    .ae-footer span:nth-child(2) {
      color: var(--ae-muted);
    }

    @media (max-width: 640px) {
      .ae-footer {
        justify-content: flex-start;
      }
    }
  `],
})
export class FooterComponent {}
