import { afterNextRender, Component, DestroyRef, ElementRef, inject, NgZone, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { PublicService, City, Specialty, DoctorsPage } from '../../../core/services/public.service';
import { FooterComponent } from '../../../shared/components/footer/footer.component';
import { DoctorAvatarComponent } from '../doctors/doctor-avatar.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink, FooterComponent, DoctorAvatarComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent {
  private readonly directory = inject(PublicService);
  private readonly destroy = inject(DestroyRef);
  private readonly root = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly zone = inject(NgZone);
  readonly cities = signal<City[] | null>(null);
  readonly specialties = signal<Specialty[] | null>(null);
  readonly doctors = signal<DoctorsPage | null>(null);
  readonly directoryUnavailable = signal(false);
  readonly scenes = [
    { name: 'Search', title: 'Find care that fits your life.', body: 'Filter by city and specialty, then compare consultation fees.', image: 'search', alt: 'A patient follows a teal route through a Moroccan neighborhood to a clinic marked with a location pin.' },
    { name: 'Profile', title: 'Know who you are booking.', body: 'Open a doctor’s profile to read about their practice before you book.', image: 'profile', alt: 'The location pin becomes a stethoscope as the doctor turns toward the patient.' },
    { name: 'Availability', title: 'Choose a time that works.', body: 'Choose a date and pick one of the doctor’s available times.', image: 'calendar', alt: 'The stethoscope becomes a clock beside a calendar with a date circled in teal.' },
    { name: 'Confirmation', title: 'Your appointment is ready.', body: 'Check your appointment details and open your account to see the visit.', image: 'confirmed', alt: 'The doctor hands the patient an appointment slip with a teal checkmark.' }
  ];

  constructor() {
    afterNextRender(() => {
      this.directory.getAllCities().pipe(takeUntilDestroyed(this.destroy)).subscribe({
        next: data => this.cities.set(data), error: () => this.cities.set(null)
      });
      this.directory.getAllSpecialties().pipe(takeUntilDestroyed(this.destroy)).subscribe({
        next: data => this.specialties.set(data), error: () => this.specialties.set(null)
      });
      this.directory.getAllDoctors(undefined, undefined, 0, 4).pipe(takeUntilDestroyed(this.destroy)).subscribe({
        next: data => this.doctors.set(data), error: () => this.directoryUnavailable.set(true)
      });
      this.zone.runOutsideAngular(() => {
        void import('./care-motion').then(({ mountCareMotion }) => {
          if (!this.destroy.destroyed) this.destroy.onDestroy(mountCareMotion(this.root.nativeElement));
        }).catch(() => { /* The complete story is available in the server-rendered markup. */ });
      });
    });
  }
}
