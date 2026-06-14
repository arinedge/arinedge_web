import { AfterViewInit, Component, ElementRef, EventEmitter, inject, Input, OnChanges, OnDestroy, Output, SimpleChanges, ViewChild } from '@angular/core';
import cytoscape from 'cytoscape';
import dagre from 'cytoscape-dagre';
import { CanonicalEntity, GraphMetric, Relationship } from '../../services/graph.service';

dagre(cytoscape);

const ENTITY_COLORS: Record<string, string> = {
  'Public Company': '#006DFF',
  Person: '#0F9F6E',
  'Private Company': '#009DFF',
  Country: '#F59E0B',
};

const DEFAULT_COLOR = '#64748B';

@Component({
  selector: 'app-graph-canvas',
  imports: [],
  templateUrl: './graph-canvas.html',
  styleUrl: './graph-canvas.scss',
})
export class GraphCanvasComponent implements AfterViewInit, OnChanges, OnDestroy {
  @Input() entities: CanonicalEntity[] = [];
  @Input() relationships: Relationship[] = [];
  @Input() metrics: Record<number, GraphMetric> = {};
  @Input() selectedEntityId: number | null = null;

  @Output() entityClick = new EventEmitter<number>();
  @Output() entityHover = new EventEmitter<number | null>();
  @Output() entityDoubleClick = new EventEmitter<number>();

  @ViewChild('container') private container!: ElementRef<HTMLDivElement>;

  private cy: cytoscape.Core | null = null;
  private readonly elementRef = inject(ElementRef);
  private rendered = false;

  ngAfterViewInit(): void {
    this.initCytoscape();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['entities'] || changes['relationships']) {
      this.renderGraph();
    }
    if (changes['selectedEntityId'] && this.cy) {
      this.updateSelection();
    }
  }

  ngOnDestroy(): void {
    this.cy?.destroy();
    this.cy = null;
  }

  private initCytoscape(): void {
    this.cy = cytoscape({
      container: this.container.nativeElement,
      style: this.getStyles(),
      layout: { name: 'grid' },
      wheelSensitivity: 0.3,
      minZoom: 0.1,
      maxZoom: 4,
    });

    this.cy.on('tap', 'node', (evt) => {
      this.entityClick.emit(Number(evt.target.id()));
    });

    this.cy.on('mouseover', 'node', (evt) => {
      this.entityHover.emit(Number(evt.target.id()));
    });

    this.cy.on('mouseout', 'node', () => {
      this.entityHover.emit(null);
    });

    this.cy.on('taphold', 'node', (evt) => {
      this.entityDoubleClick.emit(Number(evt.target.id()));
    });

    this.cy.on('tap', (evt) => {
      if (evt.target === this.cy) {
        this.cy!.nodes().unselect();
        this.entityClick.emit(-1);
      }
    });

    if (this.entities.length || this.relationships.length) {
      this.renderGraph();
    }
  }

  private renderGraph(): void {
    if (!this.cy) return;

    const nodes = this.entities.map((entity) => ({
      data: {
        id: entity.id.toString(),
        label: entity.canonical_name,
        entity_type: entity.entity_type,
        ticker: entity.ticker || '',
      },
    }));

    const edges = this.relationships.map((rel) => ({
      data: {
        id: rel.id.toString(),
        source: rel.source_entity.toString(),
        target: rel.target_entity.toString(),
        label: rel.relation_type,
        weight: rel.weight,
      },
    }));

    this.cy.elements().remove();
    this.cy.add([...nodes, ...edges]);
    this.cy.style(this.getStyles());

    const animate = !this.rendered;
    this.cy
      .layout({
        name: 'dagre',
        animate,
        animationDuration: animate ? 500 : 0,
        rankDir: 'TB',
        nodeSep: 50,
        rankSep: 100,
        spacingFactor: 1.2,
      } as any)
      .run();

    this.rendered = true;
    this.updateSelection();
  }

  private getStyles(): cytoscape.StylesheetStyle[] {
    return [
      {
        selector: 'node',
        style: {
          'background-color': (ele: any) => ENTITY_COLORS[ele.data('entity_type')] || DEFAULT_COLOR,
          label: 'data(label)',
          color: '#172033',
          'font-size': '12px',
          'text-valign': 'bottom',
          'text-halign': 'center',
          width: 'label',
          height: 'label',
          padding: '8px',
          'border-width': 2,
          'border-color': '#E2E8F0',
          'border-style': 'solid',
          shape: 'round-rectangle',
          'background-opacity': 0.9,
        },
      },
      {
        selector: 'edge',
        style: {
          width: (ele: any) => Math.max(1, (ele.data('weight') || 0.5) * 3),
          'line-color': '#94A3B8',
          'target-arrow-color': '#94A3B8',
          'target-arrow-shape': 'triangle',
          'curve-style': 'bezier',
          opacity: (ele: any) => Math.min(1, (ele.data('weight') || 0.5) / 2 + 0.3),
          label: (ele: any) => ((ele.data('weight') || 0) > 0.5 ? ele.data('label') : ''),
          'font-size': '10px',
          color: '#64748B',
          'text-background-color': '#FFFFFF',
          'text-background-opacity': 0.9,
          'text-background-padding': '2px',
        },
      },
      {
        selector: 'node:selected',
        style: {
          'border-color': '#006DFF',
          'border-width': 3,
          'outline-width': 3,
          'outline-color': '#006DFF',
          'outline-opacity': 0.6,
          'outline-offset': 4,
          'background-opacity': 1,
        },
      },
    ];
  }

  private updateSelection(): void {
    if (!this.cy) return;
    if (this.selectedEntityId != null) {
      const node = this.cy.getElementById(this.selectedEntityId.toString());
      if (node.length) {
        this.cy.nodes().unselect();
        node.select();
      }
    }
  }

  focusEntity(entityId: number): void {
    if (!this.cy) return;
    const node = this.cy.getElementById(entityId.toString());
    if (node.length) {
      this.cy.animate({
        fit: { eles: node, padding: 50 },
        duration: 300,
      });
      this.cy.nodes().unselect();
      node.select();
    }
  }

  highlightPath(entityIds: number[]): void {
    if (!this.cy) return;
    const idSet = new Set(entityIds.map((id) => id.toString()));
    this.cy.nodes().forEach((node) => {
      if (idSet.has(node.id())) {
        node.style({ opacity: 1, 'border-color': '#F59E0B', 'border-width': 3 });
      } else {
        node.style({ opacity: 0.15 });
      }
    });
    this.cy.edges().forEach((edge) => {
      const srcInPath = idSet.has(edge.source().id());
      const tgtInPath = idSet.has(edge.target().id());
      if (srcInPath && tgtInPath) {
        edge.style({ opacity: 1, 'line-color': '#F59E0B' });
      } else {
        edge.style({ opacity: 0.1 });
      }
    });
  }

  resetStyles(): void {
    if (!this.cy) return;
    this.cy.style(this.getStyles());
    this.updateSelection();
  }

  getZoom(): number {
    return this.cy?.zoom() ?? 1;
  }

  fitToScreen(): void {
    this.cy?.fit(undefined, 50);
  }
}
