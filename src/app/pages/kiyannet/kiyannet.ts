import { Component, inject, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CommandBarComponent } from '../../shared/components/command-bar/command-bar';
import { EntityListComponent } from '../../shared/components/entity-list/entity-list';
import { GraphCanvasComponent } from '../../shared/components/graph-canvas/graph-canvas';
import { EntityPanelComponent } from '../../shared/components/entity-panel/entity-panel';
import { TimeScrubberComponent } from '../../shared/components/time-scrubber/time-scrubber';
import { GraphService, CanonicalEntity, Relationship, EntitySearchParams } from '../../shared/services/graph.service';

@Component({
  selector: 'app-kiyannet',
  imports: [
    CommonModule,
    CommandBarComponent,
    EntityListComponent,
    GraphCanvasComponent,
    EntityPanelComponent,
    TimeScrubberComponent,
  ],
  templateUrl: './kiyannet.html',
  styleUrl: './kiyannet.scss',
})
export class Kiyannet implements OnInit {
  private readonly graphService = inject(GraphService);

  @ViewChild(GraphCanvasComponent) private graphCanvas!: GraphCanvasComponent;

  graphEntities: CanonicalEntity[] = [];
  graphRelationships: Relationship[] = [];
  selectedEntityId: number | null = null;
  searchParams: EntitySearchParams = {};

  ngOnInit(): void {
    this.graphService.getGraphSummary().subscribe();
    this.graphService.searchEntities({ limit: 20 }).subscribe((entities) => {
      if (entities.length > 0) {
        this.loadEntityGraph(entities[0].id);
      }
    });
  }

  onSearch(query: string): void {
    this.searchParams = { ...this.searchParams, query };
    if (query.trim()) {
      this.graphService.searchEntities({ query, limit: 1 }).subscribe((results) => {
        if (results.length > 0) {
          this.loadEntityGraph(results[0].id);
        }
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
    if (entityId != null && this.graphCanvas) {
      this.graphCanvas.highlightPath([entityId]);
    } else if (this.graphCanvas) {
      this.graphCanvas.resetStyles();
    }
  }

  onEntityDoubleClick(entityId: number): void {
    this.graphCanvas?.focusEntity(entityId);
  }

  onRefresh(): void {
    if (this.selectedEntityId) {
      this.loadEntityGraph(this.selectedEntityId);
    }
  }

  onFullPipeline(): void {
    this.graphService.triggerFullPipeline().subscribe(() => this.onRefresh());
  }

  onFitGraph(): void {
    this.graphCanvas?.fitToScreen();
  }

  onDateRangeChange(range: { start: string; end: string }): void {
    // TODO: filter graph by date range
  }

  private loadEntityGraph(entityId: number): void {
    this.selectedEntityId = entityId;
    this.graphService.getEntityGraph(entityId, 2).subscribe((data) => {
      this.graphEntities = data.entities;
      this.graphRelationships = data.relationships;
    });
  }
}
