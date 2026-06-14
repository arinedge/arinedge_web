import { Component, EventEmitter, inject, Input, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, Subscription, debounceTime, distinctUntilChanged } from 'rxjs';
import { CanonicalEntity, EntitySearchParams, GraphService } from '../../services/graph.service';

@Component({
  selector: 'app-entity-list',
  imports: [CommonModule, FormsModule],
  templateUrl: './entity-list.html',
  styleUrl: './entity-list.scss',
})
export class EntityListComponent implements OnInit {
  @Input() searchParams: EntitySearchParams = {};
  @Output() entitySelected = new EventEmitter<number>();
  @Output() searchChanged = new EventEmitter<EntitySearchParams>();

  entities: CanonicalEntity[] = [];
  loading = false;
  total = 0;
  searchQuery = '';
  private readonly graphService = inject(GraphService);
  private readonly searchSubject = new Subject<string>();
  private searchSub?: Subscription;
  private currentOffset = 0;
  private readonly pageSize = 50;
  private allLoaded = false;

  ngOnInit(): void {
    this.searchSub = this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged(),
    ).subscribe((query) => {
      this.searchQuery = query;
      this.currentOffset = 0;
      this.entities = [];
      this.allLoaded = false;
      this.searchChanged.emit({ ...this.searchParams, query, offset: 0, limit: this.pageSize });
      this.loadEntities(true);
    });
    this.loadEntities(true);
  }

  loadEntities(reset = false): void {
    if (this.loading || this.allLoaded) return;

    this.loading = true;
    const params: EntitySearchParams = {
      ...this.searchParams,
      query: this.searchQuery || undefined,
      limit: this.pageSize,
      offset: this.currentOffset,
    };

    this.graphService.searchEntities(params).subscribe({
      next: (results) => {
        if (reset) {
          this.entities = results;
        } else {
          this.entities = [...this.entities, ...results];
        }
        this.total = results.length;
        this.allLoaded = results.length < this.pageSize;
        this.currentOffset = reset ? this.pageSize : this.currentOffset + this.pageSize;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      },
    });
  }

  onSearch(query: string): void {
    this.searchSubject.next(query);
  }

  onScroll(): void {
    this.loadEntities(false);
  }

  selectEntity(id: number): void {
    this.entitySelected.emit(id);
  }
}
