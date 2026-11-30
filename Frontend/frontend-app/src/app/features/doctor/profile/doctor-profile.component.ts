import { Component, ChangeDetectorRef, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DoctorService, DoctorProfileDto } from '../services/doctor.service';
import { AuthService } from '../../../core/services/auth.service';
import { InlineFeedbackService } from '../../../core/services/inline-feedback.service';
import { InlineFeedbackComponent } from '../../../shared/components/inline-feedback/inline-feedback.component';

@Component({
  selector: 'app-doctor-profile',
  imports: [CommonModule, FormsModule, InlineFeedbackComponent],
  providers: [InlineFeedbackService],
  templateUrl: './doctor-profile.component.html',
  styleUrl: './doctor-profile.component.css'
})
export class DoctorProfileComponent implements OnInit, OnDestroy {
  profile: DoctorProfileDto = { name: '', lastName: '', email: '', phone: '', profilePic: '', cityId: 0, specialityId: 0, fees: 0, bio: '', officeAddress: '', experience: 0 };
  cities: { id: number; cityName: string }[] = [];
  specialities: { id: number; specialiteName: string }[] = [];
  loading = true;
  loadFailed = false;
  saving = false;
  selectedPhoto: File | null = null;
  previewUrl: string | null = null;
  photoFailed = false;

  constructor(private doctorService: DoctorService, private authService: AuthService,
    private cdr: ChangeDetectorRef, private feedback: InlineFeedbackService) {}

  ngOnInit(): void {
    this.loadProfile();
    this.authService.getCities().subscribe({next: data => { this.cities = data; this.cdr.detectChanges(); }});
    this.authService.getSpecialities().subscribe({next: data => { this.specialities = data; this.cdr.detectChanges(); }});
  }

  ngOnDestroy(): void { this.clearPreview(); }

  get initials(): string {
    return [this.profile.name, this.profile.lastName].filter(Boolean).map(part => part[0]).join('').toUpperCase() || 'DR';
  }

  get specialityName(): string {
    const speciality = this.specialities.find(item => item.id === this.profile.specialityId);
    return speciality?.specialiteName || '';
  }

  loadProfile(): void {
    this.loading = true;
    this.loadFailed = false;
    this.doctorService.getProfile().subscribe({
      next: data => { this.profile = data; this.loading = false; this.cdr.detectChanges(); },
      error: () => { this.loadFailed = true; this.loading = false; this.cdr.detectChanges(); }
    });
  }

  choosePhoto(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type) || file.size > 3 * 1024 * 1024) {
      this.feedback.error('Choose a JPG or PNG photo under 3 MB.', 'photo');
      return;
    }
    this.clearPreview();
    this.selectedPhoto = file;
    this.previewUrl = URL.createObjectURL(file);
    this.photoFailed = false;
    this.feedback.clear('photo');
  }

  private clearPreview(): void {
    if (this.previewUrl) URL.revokeObjectURL(this.previewUrl);
    this.previewUrl = null;
  }

  saveProfile(): void {
    if (this.saving) return;
    this.feedback.clear('profile');
    this.saving = true;
    this.doctorService.updateProfile(this.profile).subscribe({
      next: data => {
        this.profile = data;
        if (this.selectedPhoto) {
          this.doctorService.uploadPhoto(this.selectedPhoto).subscribe({
            next: saved => {
              this.profile = saved;
              this.selectedPhoto = null;
              this.clearPreview();
              this.photoFailed = false;
              this.saving = false;
              this.feedback.success('Profile and photo saved.', 'profile');
              this.cdr.detectChanges();
            },
            error: err => {
              this.saving = false;
              this.feedback.error('Profile details saved. The photo could not be uploaded. ' + (err.error?.message || 'Try saving again.'), 'profile');
              this.cdr.detectChanges();
            }
          });
        } else {
          this.saving = false;
          this.feedback.success('Profile saved.', 'profile');
          this.cdr.detectChanges();
        }
      },
      error: () => {
        this.saving = false;
        this.feedback.error('The profile could not be saved. Try again.', 'profile');
        this.cdr.detectChanges();
      }
    });
  }
}
