import { Routes } from '@angular/router';

export const PUBLIC_ROUTES: Routes = [
    {
        path: '',
        title: 'Healthcare appointments in Morocco | DocLine',
        loadComponent: () => import('./home/home.component').then(m => m.HomeComponent)
    },
    {
        path: 'doctors',
        title: 'Find doctors | DocLine',
        loadComponent: () => import('./doctors/doctors.component').then(m => m.DoctorsComponent)
    },
    {
        path: 'doctors/:id',
        title: 'Doctor profile | DocLine',
        loadComponent: () => import('./doctors/doctor-profile.component').then(m => m.DoctorProfileComponent)
    }
];

