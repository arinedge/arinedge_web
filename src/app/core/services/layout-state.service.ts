import { Injectable, computed, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class LayoutStateService {
  private readonly _sidebarOpen = signal(false);
  private readonly _rightPanelOpen = signal(false);

  readonly sidebarOpen = this._sidebarOpen.asReadonly();
  readonly rightPanelOpen = this._rightPanelOpen.asReadonly();
  readonly hasBackdrop = computed(() => this._sidebarOpen() || this._rightPanelOpen());

  toggleSidebar(): void {
    this._sidebarOpen.update((value) => !value);
  }

  openSidebar(): void {
    this._sidebarOpen.set(true);
  }

  closeSidebar(): void {
    this._sidebarOpen.set(false);
  }

  toggleRightPanel(): void {
    this._rightPanelOpen.update((value) => !value);
  }

  openRightPanel(): void {
    this._rightPanelOpen.set(true);
  }

  closeRightPanel(): void {
    this._rightPanelOpen.set(false);
  }
}
