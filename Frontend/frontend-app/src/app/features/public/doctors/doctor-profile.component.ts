import { Location } from '@angular/common';
import { Component, DestroyRef, ElementRef, Injector, afterNextRender, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { EMPTY, Subject, catchError, combineLatest, startWith, switchMap } from 'rxjs';
import { Doctor, PublicService } from '../../../core/services/public.service';
import { FooterComponent } from '../../../shared/components/footer/footer.component';
import { BookingComponent } from './booking.component';
import { DoctorAvatarComponent } from './doctor-avatar.component';

@Component({
  selector: 'app-doctor-profile',
  imports: [BookingComponent, DoctorAvatarComponent, FooterComponent, RouterLink],
  templateUrl: './doctor-profile.component.html',
  styleUrls: ['./directory-ui.css', './doctor-profile.component.css']
})
export class DoctorProfileComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(PublicService);
  private readonly location = inject(Location);
  private readonly title = inject(Title);
  private readonly injector = inject(Injector);
  private readonly destroy = inject(DestroyRef);
  private readonly booking = viewChild.required(BookingComponent);
  private readonly trigger = viewChild<ElementRef<HTMLButtonElement>>('trigger');
  readonly doctor = signal<Doctor | null>(null);
  readonly error = signal<'missing' | 'failed' | null>(null);
  readonly retry = new Subject<void>();
  readonly fromDirectory = (this.location.getState() as {fromDirectory?: string})?.fromDirectory;

  constructor() {
    combineLatest([this.route.paramMap, this.retry.pipe(startWith(undefined))]).pipe(
      switchMap(([params]) => {
        this.doctor.set(null);
        this.error.set(null);
        const key = params.get('id') ?? '';
        if (!/^[1-9]\d{0,9}$/.test(key) || +key > 2147483647) {
          this.error.set('missing');
          return EMPTY;
        }
        return this.api.getDoctor(+key).pipe(catchError(err => {
          this.error.set(err.status === 404 ? 'missing' : 'failed');
          return EMPTY;
        }));
      }),
      takeUntilDestroyed()
    ).subscribe(doctor => {
      this.doctor.set(doctor);
      afterNextRender(() => {
        if (this.destroy.destroyed || this.doctor()?.id !== doctor.id) return;
        this.title.setTitle([doctor.name, doctor.lastName].filter(Boolean).join(' ') + ' | DocLine');
        if (this.route.snapshot.queryParamMap.get('book') === '1' && this.trigger()) {
          void this.router.navigate([], {relativeTo: this.route, queryParams: {book: null}, queryParamsHandling: 'merge', replaceUrl: true});
          this.booking().open(doctor, this.trigger()!.nativeElement);
        }
      }, {injector: this.injector});
    });
  }

  back(event: MouseEvent) {
    if (this.fromDirectory && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      this.location.back();
    }
  }
}
