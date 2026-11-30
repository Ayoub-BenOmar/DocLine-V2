import { InlineFeedbackComponent } from '../../../shared/components/inline-feedback/inline-feedback.component';
import { ConfirmationService } from '../../../core/services/confirmation.service';
import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService, Specialty } from '../services/admin.service';
import { InlineFeedbackService } from '../../../core/services/inline-feedback.service';

@Component({
    selector: 'app-admin-specialties',
    standalone: true,
    imports: [CommonModule, FormsModule, InlineFeedbackComponent],
    providers: [InlineFeedbackService],
    templateUrl: './admin-specialties.component.html',
    styleUrl: './admin-specialties.component.css'
})
export class AdminSpecialtiesComponent implements OnInit {
    private readonly confirmation = inject(ConfirmationService);
    specialties: Specialty[] = [];
    newSpecialtyName = '';
    editingId: number | null = null;
    editingName = '';

    loading = true;
    error = '';
    addingSpecialty = false;

    constructor(
        private adminService: AdminService,
        private cdr: ChangeDetectorRef,
        private feedback: InlineFeedbackService
    ) { }

    ngOnInit(): void {
        this.loadSpecialties();
    }

    loadSpecialties(): void {
        this.loading = true;
        this.error = '';
        this.cdr.detectChanges();
        this.adminService.getAllSpecialties().subscribe({
            next: (data) => {
                this.specialties = data;
                this.loading = false;
                this.cdr.detectChanges();
            },
            error: (err) => {
                console.error('Error loading specialties:', err);
                this.error = 'Failed to load specialties';
                this.loading = false;
                this.cdr.detectChanges();
            }
        });
    }

    addSpecialty(): void {
        this.feedback.clear('create');
        if (!this.newSpecialtyName.trim()) {
            this.feedback.warning('Please enter a specialty name', 'create');
            return;
        }

        this.addingSpecialty = true;
        const newSpecialty: Specialty = { specialiteName: this.newSpecialtyName };

        this.adminService.addSpecialty(newSpecialty).subscribe({
            next: (response) => {
                this.specialties.push(response);
                this.newSpecialtyName = '';
                this.addingSpecialty = false;
                this.cdr.detectChanges();
                this.feedback.success('Specialty has been added successfully');
            },
            error: (err) => {
                console.error('Error adding specialty:', err);
                this.addingSpecialty = false;
                this.cdr.detectChanges();
                this.feedback.error('Failed to add specialty', 'create');
            }
        });
    }

    startEdit(specialty: Specialty): void {
        this.feedback.clear('edit');
        this.editingId = specialty.id ?? null;
        this.editingName = specialty.specialiteName;
        this.cdr.detectChanges();
    }

    cancelEdit(): void {
        this.editingId = null;
        this.editingName = '';
        this.cdr.detectChanges();
    }

    saveEdit(specialty: Specialty): void {
        this.feedback.clear('edit');
        if (!this.editingName.trim()) {
            this.feedback.warning('Specialty name cannot be empty', 'edit');
            return;
        }

        const updatedSpecialty: Specialty = { ...specialty, specialiteName: this.editingName };
        this.adminService.updateSpecialty(specialty.id!, updatedSpecialty).subscribe({
            next: () => {
                specialty.specialiteName = this.editingName;
                this.editingId = null;
                this.cdr.detectChanges();
                this.feedback.success('Specialty has been updated successfully');
            },
            error: (err) => {
                console.error('Error updating specialty:', err);
                this.cdr.detectChanges();
                this.feedback.error('Failed to update specialty', 'edit');
            }
        });
    }

    async deleteSpecialty(specialty: Specialty): Promise<void> {
        if (await this.confirmation.ask('Delete specialty', `Remove ${specialty.specialiteName} from the specialty directory.`)) {
            this.adminService.deleteSpecialty(specialty.id!).subscribe({
                next: () => {
                    const index = this.specialties.indexOf(specialty);
                    if (index > -1) {
                        this.specialties.splice(index, 1);
                    }
                    this.cdr.detectChanges();
                    this.feedback.success('Specialty has been deleted successfully');
                },
                error: (err) => {
                    console.error('Error deleting specialty:', err);
                    this.cdr.detectChanges();
                    this.feedback.error('Failed to delete specialty');
                }
            });
        }
    }
}
