import { Component, computed, input, signal } from '@angular/core';
import { Doctor } from '../../../core/services/public.service';

@Component({
  selector: 'app-doctor-avatar',
  template: `
    @if (doctor().profilePic && doctor().profilePic !== failed()) {
      <img [src]="doctor().profilePic" alt="" (error)="failed.set(doctor().profilePic)">
    } @else { <span aria-hidden="true">{{ initials() }}</span> }
  `,
  styles: `
    :host { display:grid; place-items:center; flex:none; width:var(--portrait,64px); aspect-ratio:1;
      border:1px solid #bedbd4; border-radius:16px; overflow:hidden; background:#e6f6f5; color:#165753; }
    img { width:100%; height:100%; object-fit:cover; }
    span { font:italic calc(var(--portrait,64px) * .39)/1 Georgia,serif; }
  `
})
export class DoctorAvatarComponent {
  readonly doctor = input.required<Doctor>();
  protected readonly failed = signal<string | null>(null);
  readonly initials = computed(() => [this.doctor().name, this.doctor().lastName].map(n => n?.trim().charAt(0)).join('').toLocaleUpperCase());
}
