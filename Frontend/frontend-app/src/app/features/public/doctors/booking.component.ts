import { DatePipe } from '@angular/common';
import { Component, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { Doctor } from '../../../core/services/public.service';
import { PatientService } from '../../patient/services/patient.service';
import { DoctorAvatarComponent } from './doctor-avatar.component';

interface Slot { start: string; available?: boolean; isAvailable?: boolean }

function localDate(offset: number) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

@Component({
  selector: 'app-booking',
  imports: [DatePipe, FormsModule, RouterLink, DoctorAvatarComponent],
  templateUrl: './booking.component.html',
  styleUrls: ['./directory-ui.css', './booking.component.css']
})
export class BookingComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly patient = inject(PatientService);
  private readonly destroy = inject(DestroyRef);
  private readonly panel = viewChild.required<ElementRef<HTMLDialogElement>>('panel');
  private opener?: HTMLElement;
  private slotRequest?: Subscription;
  readonly doctor = signal<Doctor | null>(null);
  readonly slots = signal<Slot[]>([]);
  readonly slotState = signal<'idle' | 'loading' | 'ready' | 'error'>('idle');
  readonly message = signal('');
  readonly saving = signal(false);
  readonly booked = signal('');
  readonly allowed = signal(false);
  date = '';
  time = '';
  reason = '';
  min = '';
  max = '';

  open(doctor: Doctor, opener: HTMLElement) {
    if (!this.auth.isAuthenticated()) {
      void this.router.navigate(['/auth/login'], {queryParams: {bookingDoctor: doctor.id}});
      return;
    }
    this.opener = opener;
    this.allowed.set(this.auth.getUserRole() === 'ROLE_PATIENT');
    this.doctor.set(doctor);
    this.date = this.time = this.reason = '';
    this.min = localDate(0);
    this.max = localDate(90);
    this.slots.set([]);
    this.slotState.set('idle');
    this.message.set('');
    this.booked.set('');
    this.panel().nativeElement.showModal();
    this.panel().nativeElement.querySelector<HTMLButtonElement>('.close')?.focus();
  }

  close() {
    if (!this.saving()) this.panel().nativeElement.close();
  }

  onClose() {
    this.slotRequest?.unsubscribe();
    this.doctor.set(null);
    this.opener?.focus({preventScroll: true});
  }

  loadSlots(clearMessage = true) {
    this.slotRequest?.unsubscribe();
    this.slots.set([]);
    this.time = '';
    if (clearMessage) this.message.set('');
    this.slotState.set('idle');
    const doctor = this.doctor();
    if (!doctor || !this.date) return;
    const weekday = new Date(this.date + 'T12:00:00').getDay();
    if (this.date < this.min || this.date > this.max || weekday === 0 || weekday === 6) {
      this.message.set('Choose a weekday within the next 90 days.');
      return;
    }
    this.slotState.set('loading');
    this.slotRequest = this.patient.getDoctorSlots(doctor.id, this.date).pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next: (slots: Slot[]) => {
        this.slots.set(slots.filter(slot => slot.available ?? slot.isAvailable));
        this.slotState.set('ready');
      },
      error: () => this.slotState.set('error')
    });
  }

  submit() {
    const doctor = this.doctor();
    if (!doctor || !this.allowed() || this.saving() || !this.time || !this.reason.trim() || this.booked()) return;
    this.saving.set(true);
    this.message.set('');
    this.patient.bookAppointment({doctorId: doctor.id, dateTime: this.time, reason: this.reason.trim()})
      .pipe(takeUntilDestroyed(this.destroy)).subscribe({
        next: result => {
          this.saving.set(false);
          this.booked.set(result.dateTime || this.time);
          this.panel().nativeElement.querySelector<HTMLHeadingElement>('#booking-title')?.focus();
        },
        error: err => {
          this.saving.set(false);
          const message = err.error?.message;
          if (err.status === 409 || /slot|unavailable|schedule/i.test(message ?? '')) {
            this.message.set('That time is unavailable. Choose another time or date.');
            this.loadSlots(false);
          } else {
            this.message.set(message || 'We couldn’t confirm this appointment. Check your appointments before trying again.');
          }
        }
      });
  }
}
