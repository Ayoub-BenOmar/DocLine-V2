import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { PatientService } from '../services/patient.service';

@Component({
    selector: 'app-patient-dashboard',
    standalone: true,
    imports: [CommonModule, RouterModule],
    templateUrl: './patient-dashboard.component.html',
    styleUrl: './patient-dashboard.component.css'
})
export class PatientDashboardComponent implements OnInit {
    upcomingAppointments: any[] = [];
    pastAppointments: any[] = [];
    totalAppointments = 0;
    upcomingCount = 0;
    loading = true;
    loadFailed = false;

    constructor(private patientService: PatientService, private cdr: ChangeDetectorRef) { }

    ngOnInit(): void {
        this.loadDashboard();
    }

    loadDashboard(): void {
        this.loading = true;
        this.loadFailed = false;
        this.cdr.detectChanges();

        this.patientService.getAppointments().subscribe({
            next: (appointments) => {
                const now = new Date();


                const allUpcoming = appointments.filter((apt: any) =>
                    new Date(apt.dateTime) >= now && apt.status !== 'COMPLETED' && apt.status !== 'CANCELLED'
                );

                this.pastAppointments = appointments.filter((apt: any) =>
                    new Date(apt.dateTime) < now || apt.status === 'COMPLETED' || apt.status === 'CANCELLED'
                );

                this.upcomingCount = allUpcoming.length;
                this.upcomingAppointments = allUpcoming.slice(0, 3);
                this.totalAppointments = appointments.length;

                this.loading = false;
                this.cdr.detectChanges();
            },
            error: (err) => {
                console.error('Error loading appointments:', err);
                this.loadFailed = true;
                this.upcomingAppointments = [];
                this.pastAppointments = [];
                this.totalAppointments = 0;
                this.upcomingCount = 0;
                this.loading = false;
                this.cdr.detectChanges();
            }
        });
    }
}

