import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

type Tone = 'info' | 'success' | 'warning' | 'alert' | 'danger' | 'neutral';

interface SimplePageData {
  eyebrow?: string;
  title?: string;
  description?: string;
  kpis?: Array<{ label: string; value: string; meta?: string; icon: string; tone?: Tone }>;
  cards?: Array<{ title: string; description: string; icon: string; tone?: Tone }>;
  pills?: string[];
  rows?: Array<{ title: string; status: string; detail: string; tone?: Tone }>;
  checklist?: string[];
}

@Component({
  selector: 'app-simple-page',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="ae-page" [class.ae-entity-graph-page]="isEntityGraph">
      <div class="ae-section-title">
        <p class="ae-eyebrow">{{ data.eyebrow || 'ArinEdge' }}</p>
        <h3>{{ title }}</h3>
        <p class="ae-muted" *ngIf="description">{{ description }}</p>
      </div>

      <div class="row g-3 mb-3" *ngIf="data.kpis?.length">
        <div class="col-12 col-md-6 col-xl-3" *ngFor="let kpi of data.kpis">
          <div class="ae-card ae-kpi">
            <div class="ae-kpi-icon"><i [class]="kpi.icon"></i></div>
            <div>
              <span class="text-muted small d-block">{{ kpi.label }}</span>
              <strong class="d-block fs-3">{{ kpi.value }}</strong>
              <small class="text-muted">{{ kpi.meta }}</small>
            </div>
          </div>
        </div>
      </div>

      <div class="row g-3" *ngIf="data.cards?.length">
        <div class="col-12 col-lg-4" *ngFor="let card of data.cards">
          <div class="ae-card ae-feature h-100">
            <i [class]="card.icon"></i>
            <h3 class="h5">{{ card.title }}</h3>
            <p class="ae-muted mb-0">{{ card.description }}</p>
          </div>
        </div>
      </div>

      <div class="ae-card mt-3" *ngIf="data.checklist?.length">
        <h3 class="h5 mb-3">{{ title }} modules</h3>
        <ul class="ae-check-list">
          <li *ngFor="let item of data.checklist">{{ item }}</li>
        </ul>
      </div>

      <div class="ae-card mt-3" *ngIf="data.pills?.length">
        <div class="ae-pill-grid">
          <span *ngFor="let pill of data.pills">{{ pill }}</span>
        </div>
      </div>

      <div class="ae-card mt-3" *ngIf="data.rows?.length">
        <div class="table-responsive">
          <table class="table ae-table align-middle">
            <thead>
              <tr>
                <th>Title</th>
                <th>Status</th>
                <th>Detail</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let row of data.rows">
                <td>{{ row.title }}</td>
                <td><span class="ae-badge" [ngClass]="toneClass(row.tone || 'neutral')">{{ row.status }}</span></td>
                <td>{{ row.detail }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  `,
})
export class SimplePageComponent {
  private readonly route = inject(ActivatedRoute);
  readonly data = (this.route.snapshot.data as SimplePageData) || {};
  readonly symbol = this.route.snapshot.paramMap.get('symbol');
  readonly isEntityGraph = this.route.snapshot.routeConfig?.path === 'entity-graph';
  readonly title = this.symbol ? `${this.data.title || 'Stock Intelligence'} - ${this.symbol}` : (this.data.title || 'ArinEdge Workspace');
  readonly description = this.data.description || '';

  toneClass(tone: Tone): string {
    return tone;
  }
}
