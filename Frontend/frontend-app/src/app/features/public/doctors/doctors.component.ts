import { Component, DestroyRef, Injector, afterNextRender, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { EMPTY, Subject, catchError, combineLatest, forkJoin, startWith, switchMap } from 'rxjs';
import { PublicService, City, Specialty, DoctorsPage } from '../../../core/services/public.service';
import { FooterComponent } from '../../../shared/components/footer/footer.component';
import { DoctorAvatarComponent } from './doctor-avatar.component';
import { BookingComponent } from './booking.component';

function positive(value: string | null) {
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0 && n <= 2147483647 ? n : undefined;
}

@Component({
  selector: 'app-doctors',
  imports: [FormsModule, RouterLink, FooterComponent, DoctorAvatarComponent, BookingComponent],
  templateUrl: './doctors.component.html',
  styleUrls: ['./directory-ui.css', './doctors.component.css']
})
export class DoctorsComponent {
  private readonly api = inject(PublicService);
  private readonly route = inject(ActivatedRoute);
  private readonly injector = inject(Injector);
  private readonly destroy = inject(DestroyRef);
  readonly router = inject(Router);
  readonly retry = new Subject<void>();
  readonly retryFilters = new Subject<void>();
  readonly filtersFailed = signal(false);
  readonly searchStarted = signal(false);
  readonly cities = signal<City[]>([]);
  readonly specialties = signal<Specialty[]>([]);
  readonly results = signal<DoctorsPage | null>(null);
  readonly failed = signal(false);
  city?: number;
  specialty?: number;
  draftCity?: number;
  draftSpecialty?: number;
  page = 1;

  constructor() {
    this.retryFilters.pipe(
      startWith(undefined),
      switchMap(() => {
        this.filtersFailed.set(false);
        return forkJoin({cities: this.api.getAllCities(), specialties: this.api.getAllSpecialties()})
          .pipe(catchError(() => { this.filtersFailed.set(true); return EMPTY; }));
      }),
      takeUntilDestroyed()
    ).subscribe(({cities, specialties}) => {
      this.cities.set(cities);
      this.specialties.set(specialties);
    });
    combineLatest([this.route.queryParamMap, this.retry.pipe(startWith(undefined))]).pipe(
      switchMap(([query]) => {
        this.city = positive(query.get('city'));
        this.specialty = positive(query.get('specialty'));
        this.draftCity = this.city;
        this.draftSpecialty = this.specialty;
        const requestedPage = positive(query.get('page'));
        this.page = requestedPage ?? 1;
        const legacyId = positive(query.get('doctor'));
        if (legacyId) {
          void this.router.navigate(['/doctors', legacyId], {replaceUrl: true});
          return EMPTY;
        }
        this.results.set(null);
        this.failed.set(false);
        this.searchStarted.set(!!(this.city || this.specialty || requestedPage || query.get('browse') === 'all'));
        if (!this.searchStarted()) return EMPTY;
        return this.api.getAllDoctors(this.city, this.specialty, this.page - 1, 10)
          .pipe(catchError(() => { this.failed.set(true); return EMPTY; }));
      }),
      takeUntilDestroyed()
    ).subscribe(page => {
      if (this.page > Math.max(1, page.totalPages)) {
        void this.navigate(this.city, this.specialty, Math.max(1, page.totalPages), true);
        return;
      }
      this.results.set(page);
      const y = history.state?.directoryY;
      if (typeof y === 'number' && y > 0) afterNextRender(() => {
        if (!this.destroy.destroyed) window.scrollTo(0, y);
      }, {injector: this.injector});
    });
  }

  rememberPosition() {
    history.replaceState({...history.state, directoryY: window.scrollY}, '');
  }

  navigate(city?: number, specialty?: number, page?: number, replaceUrl = false) {
    return this.router.navigate(['/doctors'], {
      queryParams: {city, specialty, browse: !city && !specialty && page ? 'all' : null,
        page: page && page > 1 ? page : null}, replaceUrl
    });
  }
}
