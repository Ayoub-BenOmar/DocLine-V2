import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

const icons = {
  overview: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  calendar: 'M7 3v4m10-4v4M4 10h16M5 5h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z',
  profile: 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2',
  people: 'M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-4-4M14 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm4-4a4 4 0 0 1 0 8',
  insights: 'M4 20h16M7 16v-4m5 4V5m5 11V9',
  cities: 'M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  specialties: 'M3 6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z',
  search: 'M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0Zm-2 4 6 6'
};

type WorkspaceRole = 'admin' | 'doctor' | 'patient';
interface WorkspaceLink {
  label: string;
  path: string;
  icon: keyof typeof icons;
}

const workspaces: Record<WorkspaceRole, { title: string; links: WorkspaceLink[] }> = {
  admin: {
    title: 'Administration',
    links: [
      { label: 'Overview', path: '/admin/dashboard', icon: 'overview' },
      { label: 'Doctors', path: '/admin/doctors', icon: 'profile' },
      { label: 'Patients', path: '/admin/patients', icon: 'people' },
      { label: 'Statistics', path: '/admin/statistics', icon: 'insights' },
      { label: 'Cities', path: '/admin/cities', icon: 'cities' },
      { label: 'Specialties', path: '/admin/specialties', icon: 'specialties' }
    ]
  },
  doctor: {
    title: 'Doctor workspace',
    links: [
      { label: 'Overview', path: '/doctor/dashboard', icon: 'overview' },
      { label: 'Appointments', path: '/doctor/appointments', icon: 'calendar' },
      { label: 'Medical profile', path: '/doctor/profile', icon: 'profile' }
    ]
  },
  patient: {
    title: 'Patient workspace',
    links: [
      { label: 'Overview', path: '/patient/dashboard', icon: 'overview' },
      { label: 'Appointments', path: '/patient/appointments', icon: 'calendar' },
      { label: 'My profile', path: '/patient/profile', icon: 'profile' },
      { label: 'Find doctors', path: '/doctors', icon: 'search' }
    ]
  }
};

@Component({
  selector: 'app-workspace',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './workspace.component.html',
  styleUrl: './workspace.component.css'
})
export class WorkspaceComponent {
  protected readonly workspace = workspaces[inject(ActivatedRoute).snapshot.data['workspace'] as WorkspaceRole];
  protected readonly icons = icons;
  protected readonly menuOpen = signal(false);

  protected closeMenu(button: HTMLButtonElement): void {
    if (this.menuOpen()) {
      this.menuOpen.set(false);
      button.focus();
    }
  }
}
