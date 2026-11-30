import { Component, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';

@Component({
    selector: 'app-login',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterModule],
    templateUrl: './login.component.html',
})
export class LoginComponent {
    email = '';
    password = '';
    showPassword = false;
    loading = false;
    errorMessage = '';
    showPendingModal = false;

    constructor(
        private authService: AuthService,
        private router: Router,
        private route: ActivatedRoute,
        private cdr: ChangeDetectorRef
    ) {}

    togglePasswordVisibility(): void {
        this.showPassword = !this.showPassword;
    }

    closePendingModal(): void {
        this.showPendingModal = false;
        this.authService.logout();
    }

    onLogin(): void {
        if (this.loading) return;
        if (!this.email.trim() || !this.password) {
            this.errorMessage = 'Enter your email address and password.';
            return;
        }

        this.loading = true;
        this.errorMessage = '';
        this.cdr.detectChanges();

        this.authService.login({
            email: this.email.trim(),
            password: this.password
        }).subscribe({
            next: (response: any) => {
                this.loading = false;
                this.cdr.detectChanges();

                if (response.role === 'ROLE_DOCTOR' && !response.isActivated) {
                    this.showPendingModal = true;
                    this.cdr.detectChanges();
                    return;
                }

                if (response.role === 'ROLE_ADMIN') {
                    this.router.navigate(['/admin/dashboard']);
                } else if (response.role === 'ROLE_DOCTOR') {
                    this.router.navigate(['/doctor/dashboard']);
                } else if (response.role === 'ROLE_PATIENT') {
                    const doctor = this.route.snapshot.queryParamMap.get('bookingDoctor');
                    if (doctor && /^[1-9]\d{0,9}$/.test(doctor)) {
                        this.router.navigate(['/doctors', doctor], {queryParams: {book: 1}, replaceUrl: true});
                    } else {
                        this.router.navigate(['/patient/dashboard']);
                    }
                } else {
                    this.router.navigate(['/']);
                }
            },
            error: (err: any) => {
                this.loading = false;
                console.error('Login error:', err);
                if (err.error && err.error.error) {
                    this.errorMessage = err.error.error;
                } else {
                    this.errorMessage = 'Login failed. Please check your credentials.';
                }
                this.cdr.detectChanges();
            }
        });
    }
}
