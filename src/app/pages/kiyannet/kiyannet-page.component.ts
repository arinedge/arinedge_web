import { CommonModule } from '@angular/common';
import { Component, ViewChild, inject } from '@angular/core';
import { CommandBarComponent } from '../../shared/components/command-bar/command-bar';
import { EntityListComponent } from '../../shared/components/entity-list/entity-list';
import { EntityPanelComponent } from '../../shared/components/entity-panel/entity-panel';
import { GraphCanvasComponent } from '../../shared/components/graph-canvas/graph-canvas';
import { TimeScrubberComponent } from '../../shared/components/time-scrubber/time-scrubber';
import { GraphService, CanonicalEntity, Relationship, EntitySearchParams } from '../../shared/services/graph.service';

@Component({
  selector: 'app-kiyannet-page',
  standalone: true,
  imports: [CommonModule, CommandBarComponent, EntityListComponent, EntityPanelComponent, GraphCanvasComponent, TimeScrubberComponent],
  template: `
    <section class="ae-page">
      <div class="ae-section-title">
        <div>
          <p class="ae-eyebrow">Kiyannet Event Intelligence</p>
          <h3>From headline to affected entities</h3>
          <p class="ae-muted">Map headlines into entities, sectors, projects, and risk context. The interactive graph remains the primary workspace.</p>
        </div>
      </div>

      <div class="ae-card mb-3">
        <app-command-bar
          (searchChange)="onSearch($event)"
          (filterChange)="onFilterChange($event)"
          (refresh)="onRefresh()"
          (fullPipeline)="onFullPipeline()"
          (fitGraph)="onFitGraph()"
        />
      </div>

      <div class="row g-3">
        <div class="col-12 col-xl-3">
          <div class="ae-card h-100">
            <app-entity-list [searchParams]="searchParams" (entitySelected)="onEntitySelected($event)" />
          </div>
        </div>
        <div class="col-12 col-xl-6">
          <div class="ae-card h-100">
            <app-graph-canvas
              [entities]="graphEntities"
              [relationships]="graphRelationships"
              [selectedEntityId]="selectedEntityId"
              (entityClick)="onEntityClick($event)"
              (entityHover)="onEntityHover($event)"
              (entityDoubleClick)="onEntityDoubleClick($event)"
            />
          </div>
        </div>
        <div class="col-12 col-xl-3" *ngIf="selectedEntityId">
          <div class="ae-card h-100">
            <app-entity-panel [entityId]="selectedEntityId" (close)="selectedEntityId = null" />
          </div>
        </div>
      </div>

      <div class="mt-3">
        <app-time-scrubber (dateRangeChange)="onDateRangeChange($event)" />
      </div>
    </section>
  `,
})
export class KiyannetPageComponent {
  private readonly graphService = inject(GraphService);
  @ViewChild(GraphCanvasComponent) private graphCanvas!: GraphCanvasComponent;

  graphEntities: CanonicalEntity[] = [];
  graphRelationships: Relationship[] = [];
  selectedEntityId: number | null = null;
  searchParams: EntitySearchParams = {};

  constructor() {
    this.graphService.searchEntities({ limit: 20 }).subscribe((entities) => {
      if (entities.length > 0) this.loadEntityGraph(entities[0].id);
    });
  }

  onSearch(query: string): void {
    this.searchParams = { ...this.searchParams, query };
    if (query.trim()) {
      this.graphService.searchEntities({ query, limit: 1 }).subscribe((results) => {
        if (results.length > 0) this.loadEntityGraph(results[0].id);
      });
    }
  }

  onFilterChange(filters: { entityType?: string; sector?: string }): void {
    this.searchParams = {
      ...this.searchParams,
      entity_type: filters.entityType,
      sector: filters.sector,
    };
  }

  onEntitySelected(entityId: number): void {
    this.loadEntityGraph(entityId);
  }

  onEntityClick(entityId: number): void {
    this.selectedEntityId = entityId > 0 ? entityId : null;
  }

  onEntityHover(entityId: number | null): void {
    if (entityId != null) {
      this.graphCanvas?.highlightPath([entityId]);
    } else {
      this.graphCanvas?.resetStyles();
    }
  }

  onEntityDoubleClick(entityId: number): void {
    this.graphCanvas?.focusEntity(entityId);
  }

  onRefresh(): void {
    if (this.selectedEntityId) this.loadEntityGraph(this.selectedEntityId);
  }

  onFullPipeline(): void {
    this.graphService.triggerFullPipeline().subscribe(() => this.onRefresh());
  }

  onFitGraph(): void {
    this.graphCanvas?.fitToScreen();
  }

  onDateRangeChange(_: { start: string; end: string }): void {
    // Reserved for future graph filtering.
  }

  private loadEntityGraph(entityId: number): void {
    this.selectedEntityId = entityId;
    this.graphService.getEntityGraph(entityId, 2).subscribe((data) => {
      this.graphEntities = data.entities;
      this.graphRelationships = data.relationships;
    });
  }
}
