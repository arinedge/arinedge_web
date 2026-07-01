import { AfterViewInit, Component, ElementRef, Input, OnChanges, OnDestroy, SimpleChanges, ViewChild } from '@angular/core';
import * as echarts from 'echarts';

@Component({
  selector: 'app-stock-echart',
  standalone: true,
  template: '<div #chart class="ae-stock-echart" role="img" [attr.aria-label]="label" [style.min-height]="minHeight"></div>',
  styles: [':host,.ae-stock-echart{display:block;width:100%;height:100%}'],
})
export class StockEchartComponent implements AfterViewInit, OnChanges, OnDestroy {
  @Input({ required: true }) option: echarts.EChartsOption = {};
  @Input() label = 'Stock data chart';
  @Input() minHeight = '280px';
  @ViewChild('chart') private chartElement!: ElementRef<HTMLDivElement>;

  private chart?: echarts.ECharts;
  private observer?: ResizeObserver;

  ngAfterViewInit(): void {
    this.chart = echarts.init(this.chartElement.nativeElement);
    this.render();
    this.observer = new ResizeObserver(() => this.chart?.resize());
    this.observer.observe(this.chartElement.nativeElement);
  }

  ngOnChanges(_changes: SimpleChanges): void {
    this.render();
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    this.chart?.dispose();
  }

  private render(): void {
    if (!this.chart) return;
    this.chart.setOption(this.option, true);
  }
}
