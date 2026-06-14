import { Component, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { NewsArticle } from '../../../shared/services/news.service';

@Component({
  selector: 'app-kiyannet-news-modal',
  imports: [DatePipe],
  templateUrl: './kiyannet-news-modal.html',
  styleUrl: './kiyannet-news-modal.scss',
})
export class KiyannetNewsModal {
  article = input.required<NewsArticle>();
}
