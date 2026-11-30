import { Routes } from '@angular/router';
import { WorkspaceComponent } from '../../shared/components/workspace/workspace.component';

export const PATIENT_ROUTES: Routes = [
    {
        path: '',
        component: WorkspaceComponent,
        data: { workspace: 'patient' },
        children: [
            { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
            {
                path: 'dashboard',
                title: 'Your appointments | DocLine',
                loadComponent: () => import('./dashboard/patient-dashboard.component').then(m => m.PatientDashboardComponent)
            },
            {
                path: 'appointments',
                title: 'Appointment history | DocLine',
                loadComponent: () => import('./appointments/patient-appointments.component').then(m => m.PatientAppointmentsComponent)
            },
            {
                path: 'profile',
                title: 'My profile | DocLine',
                loadComponent: () => import('./profile/patient-profile.component').then(m => m.PatientProfileComponent)
            }
        ]
    }
];

