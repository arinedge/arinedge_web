import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { NewsArticle } from '../../../shared/services/news.service';

@Component({
  selector: 'app-kiyannet-news-card',
  imports: [RouterLink, DatePipe],
  templateUrl: './kiyannet-news-card.html',
  styleUrl: './kiyannet-news-card.scss',
})
export class KiyannetNewsCard {
  article = input.required<NewsArticle>();
  view = output<NewsArticle>();
}
