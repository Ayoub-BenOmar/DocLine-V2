import { ChangeDetectorRef, Component, DestroyRef, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, of, switchMap } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AdminService, AnalyticsCell, AnalyticsCity, AnalyticsMetric, AppointmentAnalytics, City } from '../services/admin.service';

@Component({
  selector: 'app-admin-statistics',
  imports: [CommonModule, FormsModule],
  templateUrl: './admin-statistics.component.html',
  styleUrl: './admin-statistics.component.css'
})
export class AdminStatisticsComponent implements OnInit {
  private readonly service = inject(AdminService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  readonly colors = ['#0f4c4a', '#1b7a76', '#2cafaa', '#64c7c1', '#9fddd9', '#cde5e3'];
  cities: City[] = [];
  analytics: AppointmentAnalytics | null = null;
  loading = true;
  error = false;
  days = 30;
  cityId = 0;

  ngOnInit(): void {
    this.service.getAllCities().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: cities => { this.cities = cities; this.cdr.detectChanges(); }
    });
    this.route.queryParamMap.pipe(
      switchMap(params => {
        const days = Number(params.get('days'));
        this.days = [7, 30, 90].includes(days) ? days : 30;
        this.cityId = Number(params.get('city')) || 0;
        this.loading = true;
        this.error = false;
        this.cdr.detectChanges();
        return this.service.getAppointmentAnalytics(this.days, this.cityId || undefined).pipe(
          catchError(() => { this.error = true; return of(null); })
        );
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(data => {
      this.analytics = data;
      this.loading = false;
      this.cdr.detectChanges();
    });
  }

  applyFilters(): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { days: this.days, city: this.cityId || null },
      queryParamsHandling: 'merge'
    });
  }

  retry(): void {
    this.loading = true;
    this.error = false;
    this.service.getAppointmentAnalytics(this.days, this.cityId || undefined)
      .pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: data => { this.analytics = data; this.loading = false; this.cdr.detectChanges(); },
        error: () => { this.error = true; this.loading = false; this.cdr.detectChanges(); }
      });
  }

  change(metric: AnalyticsMetric, percent = false): string {
    if (metric.previous === null) return 'Prior period unavailable';
    const delta = metric.current - metric.previous;
    if (percent) return `${delta > 0 ? '+' : ''}${delta.toFixed(1)} pp`;
    if (metric.previous === 0) return delta === 0 ? '0% vs prior' : 'New vs prior';
    const change = Math.round(delta / metric.previous * 100);
    return `${change > 0 ? '+' : ''}${change}% vs prior`;
  }

  trendPoints(): string {
    const points = this.analytics?.trend ?? [];
    const maximum = Math.max(1, ...points.map(point => point.count));
    return points.map((point, index) =>
      `${points.length === 1 ? 320 : 20 + index * 600 / (points.length - 1)},${176 - point.count * 145 / maximum}`
    ).join(' ');
  }

  donut(): string {
    const shares = this.analytics?.bySpecialty ?? [];
    const total = shares.reduce((sum, item) => sum + item.count, 0);
    if (!total) return '#e6f6f5';
    let position = 0;
    const stops = shares.map((item, index) => {
      const start = position;
      position += item.count / total * 100;
      return `${this.colors[index % this.colors.length]} ${start}% ${position}%`;
    });
    return `conic-gradient(${stops.join(', ')})`;
  }

  barWidth(city: AnalyticsCity): number {
    const maximum = Math.max(1, ...(this.analytics?.byCity.map(item => item.count) ?? []));
    return city.count / maximum * 100;
  }

  cell(cityId: number, specialtyId: number): AnalyticsCell | undefined {
    return this.analytics?.heatmap.find(item => item.cityId === cityId && item.specialtyId === specialtyId);
  }

  heatColor(count: number): string {
    const maximum = Math.max(1, ...(this.analytics?.heatmap.map(item => item.appointments) ?? []));
    const intensity = count / maximum;
    return intensity === 0 ? '#f2f8f7' : intensity < .25 ? '#cde5e3'
      : intensity < .5 ? '#9fddd9' : intensity < .75 ? '#64c7c1' : '#1b7a76';
  }
}
