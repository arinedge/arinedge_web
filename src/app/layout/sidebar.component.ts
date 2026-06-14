import { CommonModule } from '@angular/common';
import { Component, HostListener, inject } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { NAV_GROUPS } from '../core/config/nav.config';
import { LayoutStateService } from '../core/services/layout-state.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
    <aside class="ae-sidebar" [class.open]="layout.sidebarOpen()">
      <div class="ae-brand-rail">
        <a routerLink="/dashboard" class="ae-brand-mark" title="ArinEdge dashboard" aria-label="ArinEdge dashboard">
          <img src="/assets/logo/arinedge-favicon-dark.png" alt="ArinEdge">
        </a>
      </div>

      <nav class="ae-nav-scroll" aria-label="Primary">
        <div class="d-grid gap-1">
          @for (item of items; track item.path) {
            <a
              [routerLink]="item.path"
              routerLinkActive="active"
              [routerLinkActiveOptions]="{ exact: item.path === '/dashboard' }"
              class="ae-nav-item"
              [attr.aria-label]="item.label"
              [attr.aria-current]="isActive(item.path) ? 'page' : null"
              [title]="item.label"
              (click)="layout.closeSidebar()"
            >
              <i [class]="item.icon"></i>
              <span>{{ item.shortLabel }}</span>
            </a>
          }
        </div>
      </nav>
    </aside>
  `,
  styles: [`
    .ae-nav-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 4px;
      min-height: 48px;
      padding: 6px 3px;
      border-radius: 11px;
      color: #52657f;
      text-align: center;
      font-size: 9.5px;
      font-weight: 700;
      line-height: 1.05;
      border: 1px solid transparent;
      width: 100%;
      max-width: 70px;
      background: transparent;
      cursor: pointer;
      transition: background-color 160ms ease, color 160ms ease, border-color 160ms ease;
      margin: 0 auto;
    }

    .ae-nav-item i {
      font-size: 18px;
      width: auto;
      color: #60748f;
    }

    .ae-nav-item span {
      display: block;
      max-width: 100%;
      overflow-wrap: anywhere;
      white-space: normal;
    }

    .ae-nav-item:hover {
      background: #eef2f7;
      color: var(--ae-navy);
    }

    .ae-nav-item.active {
      background: #e9eef4;
      color: var(--ae-blue);
    }

    .ae-nav-item.active i {
      color: var(--ae-blue);
    }

    .ae-nav-item:focus-visible {
      outline: 2px solid rgba(0, 109, 255, 0.18);
      outline-offset: 2px;
    }

    .ae-brand-rail {
      display: grid;
      place-items: center;
      padding-top: 4px;
      padding-bottom: 6px;
    }

    .ae-brand-mark {
      width: 32px;
      height: 32px;
      border-radius: 13px;
      border: 1px solid rgba(3, 19, 38, 0.08);
      background: #fff;
      box-shadow: 0 8px 18px rgba(15, 23, 42, 0.06);
      display: grid;
      place-items: center;
      overflow: hidden;
    }

    .ae-brand-mark img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .ae-nav-scroll {
      flex: 1 1 auto;
      overflow-y: auto;
      overflow-x: hidden;
      padding-right: 2px;
      scrollbar-width: thin;
      scrollbar-color: rgba(148, 163, 184, 0.55) transparent;
    }

    .ae-nav-scroll::-webkit-scrollbar {
      width: 4px;
    }

    .ae-nav-scroll::-webkit-scrollbar-track {
      background: transparent;
    }

    .ae-nav-scroll::-webkit-scrollbar-thumb {
      background: rgba(148, 163, 184, 0.55);
      border-radius: 999px;
    }
  `],
})
export class SidebarComponent {
  readonly items = NAV_GROUPS.flatMap((group) => group.items);
  readonly layout = inject(LayoutStateService);
  readonly router = inject(Router);

  constructor() {
    this.router.events.pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd)).subscribe(() => {
      this.layout.closeSidebar();
    });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.layout.closeSidebar();
  }

  isActive(path: string): boolean {
    return this.router.url === path;
  }
}
