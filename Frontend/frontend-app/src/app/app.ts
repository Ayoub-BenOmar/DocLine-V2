import { ViewportScroller } from '@angular/common';
import { Component, DOCUMENT, inject, signal } from '@angular/core';
import { ConfirmationComponent } from './shared/components/confirmation/confirmation.component';
import { NavbarComponent } from './shared/components/navbar/navbar.component';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, NavbarComponent, ConfirmationComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected readonly title = signal('frontend-app');

  constructor() {
    const page = inject(DOCUMENT);
    inject(ViewportScroller).setOffset(() => {
      const padding = page.defaultView?.getComputedStyle(page.documentElement).scrollPaddingTop;
      return [0, parseFloat(padding ?? '') || 0];
    });
  }
}
