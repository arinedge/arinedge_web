import { Component, EventEmitter, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-time-scrubber',
  imports: [CommonModule, FormsModule],
  templateUrl: './time-scrubber.html',
  styleUrl: './time-scrubber.scss',
})
export class TimeScrubberComponent {
  @Output() dateRangeChange = new EventEmitter<{ start: string; end: string }>();

  startDate = '';
  endDate = '';
  activePreset: number | null = null;

  onDateChange(): void {
    this.activePreset = null;
    if (this.startDate && this.endDate) {
      this.dateRangeChange.emit({ start: this.startDate, end: this.endDate });
    }
  }

  setPreset(days: number): void {
    this.activePreset = days;
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - days);

    this.endDate = this.formatDate(end);
    this.startDate = this.formatDate(start);
    this.dateRangeChange.emit({ start: this.startDate, end: this.endDate });
  }

  clear(): void {
    this.activePreset = null;
    this.startDate = '';
    this.endDate = '';
    this.dateRangeChange.emit({ start: '', end: '' });
  }

  private formatDate(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}
