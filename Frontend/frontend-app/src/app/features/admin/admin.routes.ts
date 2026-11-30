import { Routes } from '@angular/router';
import { WorkspaceComponent } from '../../shared/components/workspace/workspace.component';

export const ADMIN_ROUTES: Routes = [
    {
        path: '',
        component: WorkspaceComponent,
        data: { workspace: 'admin' },
        children: [
            { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
            {
                path: 'dashboard',
                title: 'Platform overview | DocLine',
                loadComponent: () => import('./dashboard/admin-dashboard.component').then(m => m.AdminDashboardComponent)
            },
            {
                path: 'patients',
                title: 'Patients | DocLine',
                loadComponent: () => import('./patients/admin-patients.component').then(m => m.AdminPatientsComponent)
            },
            {
                path: 'doctors',
                title: 'Manage doctors | DocLine',
                loadComponent: () => import('./doctors/admin-doctors.component').then(m => m.AdminDoctorsComponent)
            },
            {
                path: 'statistics',
                title: 'Statistics | DocLine',
                loadComponent: () => import('./statistics/admin-statistics.component').then(m => m.AdminStatisticsComponent)
            },
            {
                path: 'cities',
                title: 'Cities | DocLine',
                loadComponent: () => import('./cities/admin-cities.component').then(m => m.AdminCitiesComponent)
            },
            {
                path: 'specialties',
                title: 'Specialties | DocLine',
                loadComponent: () => import('./specialties/admin-specialties.component').then(m => m.AdminSpecialtiesComponent)
            }
        ]
    }
];
