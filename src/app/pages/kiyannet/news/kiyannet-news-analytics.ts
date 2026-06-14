import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import {
  NewsService,
  NewsExtraction,
} from '../../../shared/services/news.service';

@Component({
  selector: 'app-kiyannet-news-analytics',
  imports: [RouterLink],
  templateUrl: './kiyannet-news-analytics.html',
  styleUrl: './kiyannet-news-analytics.scss',
})
export class KiyannetNewsAnalytics implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly newsService = inject(NewsService);

  extraction = signal<NewsExtraction | null>(null);
  isLoading = signal(true);
  error = signal<string | null>(null);

  ngOnInit(): void {
    const newsId = Number(this.route.snapshot.paramMap.get('id'));
    if (!newsId) {
      this.error.set('Invalid news ID');
      this.isLoading.set(false);
      return;
    }
    this.newsService.getExtraction(newsId).subscribe({
      next: (res) => {
        this.extraction.set(res);
        this.isLoading.set(false);
      },
      error: () => {
        this.error.set('No analytics found for this article.');
        this.isLoading.set(false);
      },
    });
  }

  getEntities(raw: Record<string, any> | null): any[] {
    return raw?.['entities'] ?? [];
  }

  getRelationships(raw: Record<string, any> | null): any[] {
    return raw?.['relationships'] ?? [];
  }

  getEvents(entity: any): any[] {
    return entity?.['events'] ?? [];
  }

  getDatapoints(event: any): any[] {
    return event?.['datapoints'] ?? [];
  }
}
