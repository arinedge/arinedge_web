import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { KiyannetNewsCard } from './kiyannet-news-card';
import { KiyannetNewsModal } from './kiyannet-news-modal';
import {
  NewsService,
  NewsArticle,
} from '../../../shared/services/news.service';

@Component({
  selector: 'app-kiyannet-news',
  imports: [FormsModule, KiyannetNewsCard, KiyannetNewsModal],
  templateUrl: './kiyannet-news.html',
  styleUrl: './kiyannet-news.scss',
})
export class KiyannetNews implements OnInit {
  private readonly newsService = inject(NewsService);

  readonly Math = Math;

  articles = signal<NewsArticle[]>([]);
  total = signal(0);
  page = signal(1);
  perPage = 20;
  pages = signal(0);
  hasNext = signal(false);
  hasPrev = signal(false);
  isLoading = signal(false);
  error = signal<string | null>(null);

  filtersAvailable = signal<{ sources: string[]; authors: string[] } | null>(null);
  selectedSource = signal('');
  selectedAuthor = signal('');
  dateFrom = signal('');
  dateTo = signal('');

  selectedArticle = signal<NewsArticle | null>(null);

  ngOnInit(): void {
    this.loadFilters();
    this.loadArticles();
  }

  loadFilters(): void {
    this.newsService.getFilters().subscribe({
      next: (f) => this.filtersAvailable.set(f),
    });
  }

  loadArticles(): void {
    this.isLoading.set(true);
    this.error.set(null);
    this.newsService.getArticles({
      page: this.page(),
      per_page: this.perPage,
      source: this.selectedSource() || undefined,
      author: this.selectedAuthor() || undefined,
      date_from: this.dateFrom() || undefined,
      date_to: this.dateTo() || undefined,
    }).subscribe({
      next: (res) => {
        this.articles.set(res.items);
        this.total.set(res.total);
        this.pages.set(res.pages);
        this.hasNext.set(res.has_next);
        this.hasPrev.set(res.has_prev);
        this.isLoading.set(false);
      },
      error: () => {
        this.error.set('Failed to load news articles.');
        this.isLoading.set(false);
      },
    });
  }

  goToPage(p: number): void {
    if (p < 1 || p > this.pages()) return;
    this.page.set(p);
    this.loadArticles();
  }

  applyFilters(): void {
    this.page.set(1);
    this.loadArticles();
  }

  clearFilters(): void {
    this.selectedSource.set('');
    this.selectedAuthor.set('');
    this.dateFrom.set('');
    this.dateTo.set('');
    this.page.set(1);
    this.loadArticles();
  }

  openModal(article: NewsArticle): void {
    this.selectedArticle.set(article);
    const modalEl = document.getElementById('newsDetailModal');
    if (modalEl) {
      const Modal = (window as any).bootstrap.Modal;
      const modal = new Modal(modalEl);
      modal.show();
    }
  }

  getPageNumbers(): number[] {
    const total = this.pages();
    const current = this.page();
    const range: number[] = [];
    const start = Math.max(1, current - 2);
    const end = Math.min(total, current + 2);
    for (let i = start; i <= end; i++) range.push(i);
    return range;
  }
}
