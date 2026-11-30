import { afterNextRender, Component, ChangeDetectorRef, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './register.component.html'
})
export class RegisterComponent {
  firstName: string = '';
  lastName: string = '';
  email: string = '';
  password: string = '';
  confirmPassword: string = '';
  userRole: string = 'patient';
  showPassword: boolean = false;
  showConfirmPassword: boolean = false;
  loading: boolean = false;
  errorMessage = '';
  errorField: 'email' | 'password' | 'confirm' | 'form' = 'form';
  private readonly destroyRef = inject(DestroyRef);
  specialityId: string = '';
  cityId: string = '';
  medicalLicence: string = '';
  cities: any[] = [];
  specialities: any[] = [];
  showDoctorPendingModal: boolean = false;

  constructor(
    private authService: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {
    afterNextRender(() => {
      this.loadCitiesAndSpecialities();
    });
  }

  loadCitiesAndSpecialities(): void {
    this.authService.getCities().subscribe({
      next: (data) => {
        this.cities = data;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error loading cities:', err);
      }
    });

    this.authService.getSpecialities().subscribe({
      next: (data) => {
        this.specialities = data;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error loading specialities:', err);
      }
    });
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  toggleConfirmPasswordVisibility(): void {
    this.showConfirmPassword = !this.showConfirmPassword;
  }

  onRegister(): void {
    if (this.loading) return;
    this.errorMessage = '';
    this.errorField = 'form';

    if (!this.firstName.trim() || !this.lastName.trim() || !this.email.trim()) {
      this.errorMessage = 'Enter your first name, last name, and email address.';
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email.trim())) {
      this.errorField = 'email';
      this.errorMessage = 'Enter a valid email address.';
      return;
    }
    if (this.password.length < 8) {
      this.errorField = 'password';
      this.errorMessage = 'Use at least 8 characters for your password.';
      return;
    }
    if (this.password !== this.confirmPassword) {
      this.errorField = 'confirm';
      this.errorMessage = 'The passwords do not match.';
      return;
    }
    const isDoctor = this.userRole === 'doctor';
    if (isDoctor && (!this.specialityId || !this.cityId || !this.medicalLicence.trim())) {
      this.errorMessage = 'Choose a specialty and city and enter your medical licence.';
      return;
    }

    this.loading = true;
    this.authService.register({
      name: this.firstName.trim(),
      lastName: this.lastName.trim(),
      email: this.email.trim(),
      password: this.password,
      confirmPassword: this.confirmPassword,
      role: isDoctor ? 'ROLE_DOCTOR' : 'ROLE_PATIENT',
      ...(isDoctor && {
        specialityId: Number(this.specialityId),
        cityId: Number(this.cityId),
        medicalLicence: this.medicalLicence.trim()
      })
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (response) => {
        this.loading = false;
        if (response.role === 'ROLE_DOCTOR') {
          this.showDoctorPendingModal = true;
        } else {
          void this.router.navigate(['/auth/login']);
        }
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = err.status >= 500 || err.status === 0
          ? 'Registration is unavailable right now. Try again in a moment.'
          : err.error?.message ?? err.error?.error ?? 'Check your details and try again.';
        if (this.errorMessage.startsWith('This email is already registered')) this.errorField = 'email';
        this.cdr.markForCheck();
      }
    });
  }

  closeModalAndNavigate(): void {
    this.showDoctorPendingModal = false;
    this.router.navigate(['/auth/login']);
  }

}
