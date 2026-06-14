import { Component, EventEmitter, inject, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CanonicalEntityDetail, GraphEvent, GraphMetric, GraphService, Relationship } from '../../services/graph.service';

@Component({
  selector: 'app-entity-panel',
  imports: [CommonModule],
  templateUrl: './entity-panel.html',
  styleUrl: './entity-panel.scss',
})
export class EntityPanelComponent implements OnChanges {
  @Input() entityId: number | null = null;
  @Output() close = new EventEmitter<void>();

  entity: CanonicalEntityDetail | null = null;
  relationships: Relationship[] = [];
  events: GraphEvent[] = [];
  metrics: GraphMetric | null = null;
  loading = false;
  activeTab: 'relationships' | 'events' | 'metrics' = 'relationships';

  private readonly graphService = inject(GraphService);

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['entityId'] && this.entityId != null) {
      this.loadEntityDetail(this.entityId);
    }
  }

  private loadEntityDetail(id: number): void {
    this.loading = true;
    this.entity = null;
    this.relationships = [];
    this.events = [];
    this.metrics = null;

    this.graphService.getEntity(id).subscribe({
      next: (entity) => {
        this.entity = entity;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      },
    });

    this.graphService.getEntityRelationships(id).subscribe({
      next: (rels) => {
        this.relationships = rels;
      },
    });

    this.graphService.getEntityEvents(id).subscribe({
      next: (evts) => {
        this.events = evts;
      },
    });

    this.graphService.getEntityMetrics(id).subscribe({
      next: (m) => {
        this.metrics = m;
      },
    });
  }

  setActiveTab(tab: 'relationships' | 'events' | 'metrics'): void {
    this.activeTab = tab;
  }

  onClose(): void {
    this.close.emit();
  }
}
