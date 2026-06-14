import { Component, EventEmitter, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-command-bar',
  imports: [CommonModule, FormsModule],
  templateUrl: './command-bar.html',
  styleUrl: './command-bar.scss',
})
export class CommandBarComponent {
  @Output() searchChange = new EventEmitter<string>();
  @Output() filterChange = new EventEmitter<{ entityType?: string; sector?: string }>();
  @Output() refresh = new EventEmitter<void>();
  @Output() fullPipeline = new EventEmitter<void>();
  @Output() fitGraph = new EventEmitter<void>();

  entityTypes = ['Public Company', 'Private Company', 'Person', 'Country', 'Government', 'Financial Institution'];
  searchText = '';
  selectedType = '';

  onSearch(): void {
    this.searchChange.emit(this.searchText);
  }

  onFilterChange(): void {
    this.filterChange.emit({
      entityType: this.selectedType || undefined,
    });
  }

  onRefresh(): void {
    this.refresh.emit();
  }

  onFullPipeline(): void {
    this.fullPipeline.emit();
  }

  onFitGraph(): void {
    this.fitGraph.emit();
  }
}
