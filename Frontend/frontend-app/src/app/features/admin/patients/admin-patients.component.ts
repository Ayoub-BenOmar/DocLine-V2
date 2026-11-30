import { InlineFeedbackComponent } from '../../../shared/components/inline-feedback/inline-feedback.component';
import { ConfirmationService } from '../../../core/services/confirmation.service';
import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AdminService, Patient } from '../services/admin.service';
import { InlineFeedbackService } from '../../../core/services/inline-feedback.service';

@Component({
    selector: 'app-admin-patients',
    standalone: true,
    imports: [CommonModule, InlineFeedbackComponent],
    providers: [InlineFeedbackService],
    templateUrl: './admin-patients.component.html',
    styleUrl: './admin-patients.component.css'
})
export class AdminPatientsComponent implements OnInit {
    private readonly confirmation = inject(ConfirmationService);
    patients: Patient[] = [];
    loading = true;
    loadFailed = false;
    readonly failedPhotos = new Set<number>();

    initials(patient: Patient): string {
        return [patient.name, patient.lastName].filter(Boolean).map(part => part[0]).join('').toUpperCase() || 'PT';
    }

    constructor(
        private adminService: AdminService,
        private cdr: ChangeDetectorRef,
        private feedback: InlineFeedbackService
    ) { }

    ngOnInit(): void {
        this.loadPatients();
    }

    loadPatients() {
        this.loading = true;
        this.loadFailed = false;
        this.cdr.detectChanges();
        this.adminService.getAllPatients().subscribe({
            next: (data) => {
                this.patients = data;
                this.loading = false;
                this.cdr.detectChanges();
            },
            error: (err) => {
                console.error('Error loading patients', err);
                this.feedback.error('Failed to load patients');
                this.loadFailed = true;
                this.loading = false;
                this.cdr.detectChanges();
            }
        });
    }

    async suspendPatient(patient: Patient): Promise<void> {
        const action = patient.status === 'SUSPENDED' ? 'unsuspend' : 'suspend';
        if (await this.confirmation.ask(action === 'suspend' ? 'Suspend patient' : 'Restore access', `Change DocLine access for ${patient.name} ${patient.lastName}.`, action === 'suspend')) {
            this.adminService.suspendPatient(patient.id).subscribe({
                next: () => {
                    patient.status = patient.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';
                    this.cdr.detectChanges();
                    const message = patient.status === 'SUSPENDED'
                        ? 'Patient has been suspended'
                        : 'Patient has been activated';
                    this.feedback.success(message);
                },
                error: (err) => {
                    console.error('Error suspending patient:', err);
                    this.feedback.error('Failed to update patient status');
                }
            });
        }
    }
}
