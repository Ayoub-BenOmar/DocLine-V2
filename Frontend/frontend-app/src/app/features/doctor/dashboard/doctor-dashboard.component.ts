import { CommonModule } from '@angular/common';
import { afterNextRender, Component, computed, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { interval } from 'rxjs';
import { InlineFeedbackService } from '../../../core/services/inline-feedback.service';
import { InlineFeedbackComponent } from '../../../shared/components/inline-feedback/inline-feedback.component';
import { AppointmentResponseDto, DoctorService, MedicalReportDto, Unavailability, UnavailabilityDto } from '../services/doctor.service';

import { practiceTime } from '../practice-time';

const emptyReport = (): MedicalReportDto => ({
  bloodType: '', pastIllnesses: '', surgeries: '', allergies: '', chronic: '', doctorNote: ''
});

@Component({
  selector: 'app-doctor-dashboard',
  imports: [CommonModule, FormsModule, RouterLink, InlineFeedbackComponent],
  providers: [InlineFeedbackService],
  templateUrl: './doctor-dashboard.component.html',
  styleUrl: './doctor-dashboard.component.css'
})
export class DoctorDashboardComponent {
  private readonly service = inject(DoctorService);
  private readonly feedback = inject(InlineFeedbackService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly clock = signal(practiceTime());
  readonly today = computed(() => this.clock().slice(0, 10));
  private readonly appointments = signal<AppointmentResponseDto[]>([]);
  private readonly absences = signal<Unavailability[]>([]);
  readonly scheduleState = signal<'loading' | 'ready' | 'error'>('loading');
  readonly absenceState = signal<'loading' | 'ready' | 'error'>('loading');

  readonly visits = computed(() => this.appointments()
    .filter(a => a.dateTime?.startsWith(this.today()))
    .sort((a, b) => a.dateTime.localeCompare(b.dateTime)));
  readonly nextVisit = computed(() => this.visits().find(a =>
    a.status === 'CONFIRMED' && a.dateTime.slice(0, 19) >= this.clock()));
  readonly pendingCount = computed(() => this.appointments().filter(a => a.status === 'PENDING').length);
  readonly upcomingAbsences = computed(() => this.absences().filter(a => a.endDate >= this.today())
    .sort((a, b) => a.startDate.localeCompare(b.startDate)));

  readonly availabilityDialog = viewChild.required<ElementRef<HTMLDialogElement>>('availability');
  readonly reportDialog = viewChild.required<ElementRef<HTMLDialogElement>>('report');
  readonly savingAbsence = signal(false);
  readonly savingReport = signal(false);
  newAbsence: UnavailabilityDto = { startDate: '', endDate: '', reason: '' };
  selectedVisit: AppointmentResponseDto | null = null;
  medicalReport = emptyReport();

  constructor() {
    this.loadAppointments();
    this.loadAbsences();
    afterNextRender(() => interval(15000).pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.clock.set(practiceTime())));
  }

  loadAppointments(): void {
    this.scheduleState.set('loading');
    this.service.getMyAppointments().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: data => { this.appointments.set(data); this.scheduleState.set('ready'); },
      error: () => this.scheduleState.set('error')
    });
  }

  loadAbsences(): void {
    this.absenceState.set('loading');
    this.service.getMyUnavailabilities().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: data => { this.absences.set(data); this.absenceState.set('ready'); },
      error: () => this.absenceState.set('error')
    });
  }

  canComplete(visit: AppointmentResponseDto): boolean {
    return (visit.status === 'CONFIRMED' || visit.status === 'PENDING') && visit.dateTime.slice(0, 19) <= this.clock();
  }

  openAvailability(): void {
    this.feedback.clear('availability');
    this.availabilityDialog().nativeElement.showModal();
  }

  saveAbsence(): void {
    if (this.savingAbsence()) return;
    const { startDate, endDate, reason } = this.newAbsence;
    if (!reason.trim() || startDate < this.today() || endDate < startDate) {
      this.feedback.error('Check the dates and enter a reason for the absence.', 'availability');
      return;
    }
    this.savingAbsence.set(true);
    this.service.addUnavailability({ startDate, endDate, reason: reason.trim() }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.savingAbsence.set(false);
        this.availabilityDialog().nativeElement.close();
        this.newAbsence = { startDate: '', endDate: '', reason: '' };
        this.feedback.success('Time off saved.');
        this.loadAbsences();
      },
      error: err => {
        this.savingAbsence.set(false);
        this.feedback.error(err.error?.message || 'Could not save time off. Check the dates and try again.', 'availability');
      }
    });
  }

  openReport(visit: AppointmentResponseDto): void {
    this.selectedVisit = visit;
    this.medicalReport = {
      bloodType: visit.patientBloodType ?? '', pastIllnesses: visit.patientPastIllnesses ?? '',
      surgeries: visit.patientSurgeries ?? '', allergies: visit.patientAllergies ?? '',
      chronic: visit.patientChronic ?? '', doctorNote: ''
    };
    this.feedback.clear('report');
    this.reportDialog().nativeElement.showModal();
  }

  saveReport(): void {
    if (!this.selectedVisit || this.savingReport()) return;
    if (!this.medicalReport.doctorNote.trim()) {
      this.feedback.error('Enter visit notes before saving.', 'report');
      return;
    }
    this.savingReport.set(true);
    this.service.completeAppointment(this.selectedVisit.id, this.medicalReport).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.savingReport.set(false);
        this.reportDialog().nativeElement.close();
        this.feedback.success('Visit completed and medical report saved.');
        this.loadAppointments();
      },
      error: () => {
        this.savingReport.set(false);
        this.feedback.error('Could not complete this visit. Your notes are still here.', 'report');
      }
    });
  }
}
