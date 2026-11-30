import { InlineFeedbackComponent } from '../../../shared/components/inline-feedback/inline-feedback.component';
import { ConfirmationService } from '../../../core/services/confirmation.service';
import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService, City } from '../services/admin.service';
import { InlineFeedbackService } from '../../../core/services/inline-feedback.service';

@Component({
    selector: 'app-admin-cities',
    standalone: true,
    imports: [CommonModule, FormsModule, InlineFeedbackComponent],
    providers: [InlineFeedbackService],
    templateUrl: './admin-cities.component.html',
    styleUrl: './admin-cities.component.css'
})
export class AdminCitiesComponent implements OnInit {
    private readonly confirmation = inject(ConfirmationService);
    cities: City[] = [];
    newCityName = '';
    editingId: number | null = null;
    editingName = '';

    loading = true;
    error = '';
    addingCity = false;

    constructor(
        private adminService: AdminService,
        private cdr: ChangeDetectorRef,
        private feedback: InlineFeedbackService
    ) { }

    ngOnInit(): void {
        this.loadCities();
    }

    loadCities(): void {
        this.loading = true;
        this.error = '';
        this.cdr.detectChanges();
        this.adminService.getAllCities().subscribe({
            next: (data) => {
                this.cities = data;
                this.loading = false;
                this.cdr.detectChanges();
            },
            error: (err) => {
                console.error('Error loading cities:', err);
                this.error = 'Failed to load cities';
                this.loading = false;
                this.cdr.detectChanges();
            }
        });
    }

    addCity(): void {
        this.feedback.clear('create');
        if (!this.newCityName.trim()) {
            this.feedback.warning('Please enter a city name', 'create');
            return;
        }

        this.addingCity = true;
        const newCity: City = { cityName: this.newCityName };

        this.adminService.addCity(newCity).subscribe({
            next: (response) => {
                this.cities.push(response);
                this.newCityName = '';
                this.addingCity = false;
                this.cdr.detectChanges();
                this.feedback.success('City has been added successfully');
            },
            error: (err) => {
                console.error('Error adding city:', err);
                this.addingCity = false;
                this.cdr.detectChanges();
                this.feedback.error('Failed to add city', 'create');
            }
        });
    }

    startEdit(city: City): void {
        this.feedback.clear('edit');
        this.editingId = city.id ?? null;
        this.editingName = city.cityName;
        this.cdr.detectChanges();
    }

    cancelEdit(): void {
        this.editingId = null;
        this.editingName = '';
        this.cdr.detectChanges();
    }

    saveEdit(city: City): void {
        this.feedback.clear('edit');
        if (!this.editingName.trim()) {
            this.feedback.warning('City name cannot be empty', 'edit');
            return;
        }

        const updatedCity: City = { ...city, cityName: this.editingName };
        this.adminService.updateCity(city.id!, updatedCity).subscribe({
            next: () => {
                city.cityName = this.editingName;
                this.editingId = null;
                this.cdr.detectChanges();
                this.feedback.success('City has been updated successfully');
            },
            error: (err) => {
                console.error('Error updating city:', err);
                this.cdr.detectChanges();
                this.feedback.error('Failed to update city', 'edit');
            }
        });
    }

    async deleteCity(city: City): Promise<void> {
        if (await this.confirmation.ask('Delete city', `Remove ${city.cityName} from the city directory.`)) {
            this.adminService.deleteCity(city.id!).subscribe({
                next: () => {
                    const index = this.cities.indexOf(city);
                    if (index > -1) {
                        this.cities.splice(index, 1);
                    }
                    this.cdr.detectChanges();
                    this.feedback.success('City has been deleted successfully');
                },
                error: (err) => {
                    console.error('Error deleting city:', err);
                    this.cdr.detectChanges();
                    this.feedback.error('Failed to delete city');
                }
            });
        }
    }
}
