import { Component, ChangeDetectorRef, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AdminService, Doctor } from '../services/admin.service';

@Component({
  selector: 'app-admin-dashboard',
  imports: [CommonModule, RouterLink],
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.css'
})
export class AdminDashboardComponent implements OnInit {
  doctors: Doctor[] = [];
  patientCount: number | null = null;
  doctorsLoading = true;
  patientsLoading = true;
  doctorsFailed = false;
  patientsFailed = false;
  readonly failedPhotos = new Set<number>();

  constructor(private adminService: AdminService, private cdr: ChangeDetectorRef) {}

  get pendingDoctors(): Doctor[] {
    return this.doctors.filter(doctor => doctor.status === 'PENDING_VERIFICATION');
  }

  get recentApplications(): Doctor[] {
    return this.pendingDoctors.slice(0, 5);
  }

  get doctorCount(): number {
    return this.doctors.length;
  }

  initials(doctor: Doctor): string {
    return [doctor.name, doctor.lastName].filter(Boolean).map(part => part[0]).join('').toUpperCase() || 'DR';
  }

  ngOnInit(): void {
    this.loadDoctors();
    this.loadPatients();
  }

  loadDoctors(): void {
    this.doctorsLoading = true;
    this.doctorsFailed = false;
    this.adminService.getAllDoctors().subscribe({
      next: doctors => {
        this.doctors = doctors;
        this.doctorsLoading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.doctorsFailed = true;
        this.doctorsLoading = false;
        this.cdr.detectChanges();
      }
    });
  }

  loadPatients(): void {
    this.patientsLoading = true;
    this.patientsFailed = false;
    this.adminService.getAllPatients().subscribe({
      next: patients => {
        this.patientCount = patients.length;
        this.patientsLoading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.patientsFailed = true;
        this.patientsLoading = false;
        this.cdr.detectChanges();
      }
    });
  }
}
