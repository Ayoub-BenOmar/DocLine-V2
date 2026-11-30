import { afterNextRender, Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.css'
})
export class NavbarComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly menuButton = viewChild<ElementRef<HTMLButtonElement>>('menuButton');
  private readonly profileDetails = viewChild<ElementRef<HTMLDetailsElement>>('profileDetails');

  protected readonly menuOpen = signal(false);
  protected readonly dashboard = signal<string | null>(null);
  protected readonly userName = signal('');
  protected readonly userEmail = signal('');
  protected readonly userInitials = signal('DL');
  protected readonly userRoleLabel = signal('');

  constructor() {
    afterNextRender(() => this.refreshAccount());
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd),
      takeUntilDestroyed()
    ).subscribe(() => {
      this.menuOpen.set(false);
      this.closeProfileMenu();
      this.refreshAccount();
    });
  }

  protected closeMenu(restoreFocus = false): void {
    this.closeProfileMenu();
    if (!this.menuOpen()) return;
    this.menuOpen.set(false);
    if (restoreFocus) this.menuButton()?.nativeElement.focus();
  }

  protected closeAllMenus(): void {
    this.closeMenu(true);
    this.closeProfileMenu();
  }

  protected logout(): void {
    this.auth.logout();
    this.closeMenu(true);
    this.refreshAccount();
  }

  private refreshAccount(): void {
    const dashboard = this.auth.getDashboardPath();
    this.dashboard.set(dashboard ?? null);
    if (!dashboard || typeof localStorage === 'undefined') {
      this.userName.set('');
      this.userEmail.set('');
      this.userInitials.set('DL');
      this.userRoleLabel.set('');
      return;
    }

    const name = localStorage.getItem('user_name')?.trim() ?? '';
    const email = localStorage.getItem('user_email')?.trim() ?? '';
    const role = localStorage.getItem('user_role') ?? '';
    this.userName.set(name || email.split('@')[0] || 'DocLine user');
    this.userEmail.set(email);
    this.userInitials.set(this.getInitials(name || email));
    this.userRoleLabel.set(role === 'ROLE_DOCTOR'
      ? 'Doctor account'
      : role === 'ROLE_ADMIN'
        ? 'Administrator'
        : 'Patient account');
  }

  private closeProfileMenu(): void {
    const details = this.profileDetails()?.nativeElement;
    if (details) details.open = false;
  }

  private getInitials(value: string): string {
    const source = value.includes('@') ? value.split('@')[0] : value;
    const parts = source.split(/[\s._-]+/).filter(Boolean);
    if (parts.length === 0) return 'DL';
    return parts.slice(0, 2).map(part => part[0]).join('').toUpperCase();
  }
}
