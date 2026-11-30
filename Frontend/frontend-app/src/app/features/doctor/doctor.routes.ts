import { Routes } from '@angular/router';
import { WorkspaceComponent } from '../../shared/components/workspace/workspace.component';

export const DOCTOR_ROUTES: Routes = [
  {
      path: '',
      component: WorkspaceComponent,
      data: { workspace: 'doctor' },
      children: [
          { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
          {
              path: 'dashboard',
              title: 'Clinical overview | DocLine',
              loadComponent: () => import('./dashboard/doctor-dashboard.component').then(m => m.DoctorDashboardComponent)
          },
          {
              path: 'appointments',
              title: 'Doctor appointments | DocLine',
              loadComponent: () => import('./appointments/doctor-appointments.component').then(m => m.DoctorAppointmentsComponent)
          },
          {
              path: 'profile',
              title: 'Medical profile | DocLine',
              loadComponent: () => import('./profile/doctor-profile.component').then(m => m.DoctorProfileComponent)
          }
      ]
  }
];
