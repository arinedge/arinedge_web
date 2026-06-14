import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

const API_BASE = `${environment.apiUrl}/api/v1/news`;

export interface NewsArticle {
  id: number;
  guid: string | null;
  title: string | null;
  link: string | null;
  description: string | null;
  author: string | null;
  category: string | null;
  image_url: string | null;
  source_name: string | null;
  source_url: string | null;
  published_at: string | null;
  created_at: string | null;
}

export interface PaginatedNewsResponse {
  items: NewsArticle[];
  total: number;
  page: number;
  per_page: number;
  pages: number;
  has_next: boolean;
  has_prev: boolean;
}

export interface NewsFilters {
  sources: string[];
  authors: string[];
  date_range: { min: string | null; max: string | null };
}

export interface NewsExtraction {
  id: number;
  news_id: number;
  status: string | null;
  raw_llm_response: Record<string, any> | null;
  validated_output: Record<string, any> | null;
  prompt_tokens: number | null;
  completion_tokens: number | null;
  total_tokens: number | null;
  provider: string | null;
  model: string | null;
  error_message: string | null;
  retry_count: number | null;
  processing_time_ms: number | null;
  created_at: string | null;
  completed_at: string | null;
}

export interface NewsQueryParams {
  page?: number;
  per_page?: number;
  source?: string;
  author?: string;
  date_from?: string;
  date_to?: string;
}

@Injectable({ providedIn: 'root' })
export class NewsService {
  private readonly http = inject(HttpClient);

  getArticles(params: NewsQueryParams): Observable<PaginatedNewsResponse> {
    let httpParams = new HttpParams();
    if (params.page) httpParams = httpParams.set('page', params.page);
    if (params.per_page) httpParams = httpParams.set('per_page', params.per_page);
    if (params.source) httpParams = httpParams.set('source', params.source);
    if (params.author) httpParams = httpParams.set('author', params.author);
    if (params.date_from) httpParams = httpParams.set('date_from', params.date_from);
    if (params.date_to) httpParams = httpParams.set('date_to', params.date_to);
    return this.http.get<PaginatedNewsResponse>(API_BASE, { params: httpParams });
  }

  getFilters(): Observable<NewsFilters> {
    return this.http.get<NewsFilters>(`${API_BASE}/filters`);
  }

  getExtraction(newsId: number): Observable<NewsExtraction> {
    return this.http.get<NewsExtraction>(`${API_BASE}/${newsId}/extraction`);
  }
}
