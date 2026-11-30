import { InlineFeedbackComponent } from '../../../shared/components/inline-feedback/inline-feedback.component';
import { ConfirmationService } from '../../../core/services/confirmation.service';
import { Component, ElementRef, inject, OnInit, ChangeDetectorRef, viewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AdminService, Doctor } from '../services/admin.service';
import { InlineFeedbackService } from '../../../core/services/inline-feedback.service';
import { ActivatedRoute, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DestroyRef } from '@angular/core';

@Component({
    selector: 'app-admin-doctors',
    standalone: true,
    imports: [CommonModule, InlineFeedbackComponent],
    providers: [InlineFeedbackService],
    templateUrl: './admin-doctors.component.html',
    styleUrl: './admin-doctors.component.css'
})
export class AdminDoctorsComponent implements OnInit {
    private readonly confirmation = inject(ConfirmationService);
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);
    private readonly destroyRef = inject(DestroyRef);
    private readonly detailsDialog = viewChild<ElementRef<HTMLDialogElement>>('detailsDialog');
    private requestedDoctorId: number | null = null;
    doctors: Doctor[] = [];
    filteredDoctors: Doctor[] = [];
    loading = true;
    loadFailed = false;
    currentFilter: string = 'all';
    selectedDoctor: Doctor | null = null;
    showDetailsModal = false;
    readonly failedPhotos = new Set<number>();

    constructor(
        private adminService: AdminService,
        private cdr: ChangeDetectorRef,
        private feedback: InlineFeedbackService
    ) { }

    ngOnInit(): void {
        this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(params => {
            const requestedFilter = params.get('status');
            const filter = ['all', 'pending', 'active', 'suspended', 'rejected'].includes(requestedFilter ?? '')
                ? requestedFilter! : 'all';
            this.applyFilter(filter);
            const id = Number(params.get('doctor'));
            this.requestedDoctorId = Number.isInteger(id) && id > 0 ? id : null;
            this.openRequestedDoctor();
        });
        this.loadDoctors();
    }

    loadDoctors() {
        this.loading = true;
        this.loadFailed = false;
        this.cdr.detectChanges();
        this.adminService.getAllDoctors().subscribe({
            next: (data) => {
                this.doctors = data;
                this.applyFilter(this.currentFilter);
                this.loading = false;
                this.cdr.detectChanges();
                this.openRequestedDoctor();
            },
            error: (err) => {
                console.error('Error loading doctors', err);
                this.feedback.error('Failed to load doctors');
                this.loadFailed = true;
                this.loading = false;
                this.cdr.detectChanges();
            }
        });
    }

    applyFilter(filter: string) {
        this.currentFilter = filter;
        if (filter === 'all') {
            this.filteredDoctors = this.doctors;
        } else if (filter === 'pending') {
            this.filteredDoctors = this.doctors.filter(d => d.status === 'PENDING_VERIFICATION');
        } else if (filter === 'active') {
            this.filteredDoctors = this.doctors.filter(d => d.status === 'ACTIVE');
        } else if (filter === 'suspended') {
            this.filteredDoctors = this.doctors.filter(d => d.status === 'SUSPENDED');
        } else if (filter === 'rejected') {
            this.filteredDoctors = this.doctors.filter(d => d.status === 'REJECTED');
        }
        this.cdr.detectChanges();
    }

    selectFilter(filter: string): void {
        this.router.navigate([], {
            relativeTo: this.route,
            queryParams: { status: filter === 'all' ? null : filter, doctor: null },
            queryParamsHandling: 'merge'
        });
    }

    viewDetails(doctor: Doctor) {
        this.selectedDoctor = doctor;
        this.showDetailsModal = true;
        this.cdr.detectChanges();
        this.detailsDialog()?.nativeElement.showModal();
    }

    closeModal() {
        this.detailsDialog()?.nativeElement.close();
    }

    onDetailsClosed() {
        this.feedback.clear('details');
        this.showDetailsModal = false;
        this.selectedDoctor = null;
        this.requestedDoctorId = null;
        if (this.route.snapshot.queryParamMap.has('doctor')) {
            this.router.navigate([], { relativeTo: this.route, queryParams: { doctor: null }, queryParamsHandling: 'merge', replaceUrl: true });
        }
    }

    private openRequestedDoctor(): void {
        if (!this.requestedDoctorId || this.loading || this.showDetailsModal) return;
        const doctor = this.doctors.find(item => item.id === this.requestedDoctorId);
        if (doctor) {
            this.viewDetails(doctor);
        } else {
            this.feedback.warning('This doctor application is no longer available.');
            this.requestedDoctorId = null;
            this.router.navigate([], { relativeTo: this.route, queryParams: { doctor: null }, queryParamsHandling: 'merge', replaceUrl: true });
        }
    }

    initials(doctor: Doctor): string {
        return [doctor.name, doctor.lastName].filter(Boolean).map(part => part[0]).join('').toUpperCase() || 'DR';
    }

    async approveDoctor(doctorId: number): Promise<void> {
        if (await this.confirmation.ask('Approve doctor', 'This doctor will be able to sign in and receive bookings.', false)) {
            this.adminService.approveDoctor(doctorId).subscribe({
                next: () => {
                    this.feedback.success('Doctor has been approved successfully');
                    this.loadDoctors();
                    this.closeModal();
                },
                error: (err) => {
                    console.error('Error approving doctor', err);
                    this.feedback.error('Failed to approve doctor', this.showDetailsModal ? 'details' : 'page');
                }
            });
        }
    }

    async rejectDoctor(doctorId: number): Promise<void> {
        if (await this.confirmation.ask('Reject doctor', 'This doctor will lose access to the doctor workspace.')) {
            this.adminService.rejectDoctor(doctorId).subscribe({
                next: () => {
                    this.feedback.success('Doctor has been rejected');
                    this.loadDoctors();
                    this.closeModal();
                },
                error: (err) => {
                    console.error('Error rejecting doctor', err);
                    this.feedback.error('Failed to reject doctor', this.showDetailsModal ? 'details' : 'page');
                }
            });
        }
    }

    async suspendDoctor(doctorId: number): Promise<void> {
        if (await this.confirmation.ask('Change access', 'Change whether this doctor can access DocLine.')) {
            this.adminService.suspendDoctor(doctorId).subscribe({
                next: () => {
                    this.feedback.success('Doctor suspension status has been updated');
                    this.loadDoctors();
                    this.closeModal();
                },
                error: (err) => {
                    console.error('Error suspending doctor', err);
                    this.feedback.error('Failed to update doctor status', this.showDetailsModal ? 'details' : 'page');
                }
            });
        }
    }

    getStatusClass(status: string): string {
        switch (status) {
            case 'ACTIVE':
                return 'bg-green-100 text-green-800';
            case 'PENDING_VERIFICATION':
                return 'bg-yellow-100 text-yellow-800';
            case 'SUSPENDED':
                return 'bg-red-100 text-red-800';
            case 'REJECTED':
                return 'bg-gray-100 text-gray-800';
            default:
                return 'bg-gray-100 text-gray-800';
        }
    }

    getStatusLabel(status: string): string {
        switch (status) {
            case 'ACTIVE':
                return 'Active';
            case 'PENDING_VERIFICATION':
                return 'Pending';
            case 'SUSPENDED':
                return 'Suspended';
            case 'REJECTED':
                return 'Rejected';
            default:
                return status;
        }
    }
}
