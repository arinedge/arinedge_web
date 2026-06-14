import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { LayoutStateService } from '../core/services/layout-state.service';
import { FooterComponent } from './footer.component';
import { LiveUpdatesPanelComponent } from './live-updates-panel.component';
import { QuickActionsComponent } from './quick-actions.component';
import { SidebarComponent } from './sidebar.component';
import { TopbarComponent } from './topbar.component';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [CommonModule, RouterOutlet, SidebarComponent, TopbarComponent, FooterComponent, LiveUpdatesPanelComponent, QuickActionsComponent],
  template: `
    <div class="ae-app">
      <app-sidebar />
      <div class="ae-backdrop" *ngIf="layout.hasBackdrop()" (click)="closePanels()"></div>
      <main class="ae-main">
        <app-topbar />
        <div class="ae-shell-content">
          <router-outlet />
        </div>
        <app-footer />
      </main>
      <app-live-updates-panel />
      <app-quick-actions />
    </div>
  `,
})
export class AppShellComponent {
  readonly layout = inject(LayoutStateService);

  closePanels(): void {
    this.layout.closeSidebar();
    this.layout.closeRightPanel();
  }
}
