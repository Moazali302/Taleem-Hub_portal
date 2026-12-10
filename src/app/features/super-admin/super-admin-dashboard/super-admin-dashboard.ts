import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  HostListener,
  OnDestroy,
  OnInit,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Subject, Subscription, finalize, takeUntil } from 'rxjs';
import {
  SuperAdminDashboard,
  SuperAdminDashboardDemoRequest,
  SuperAdminDashboardSchool,
} from '@app/core/models/super-admin-dashboard.model';
import { SuperAdminRevenueAnalytics } from '@app/core/models/super-admin-revenue.model';
import { SummaryCardData } from '@app/core/models/summary-card.model';
import { SuperAdminDashboardService } from '@app/core/services/super-admin-dashboard.service';
import { CardComponent } from '@app/shared/components/Card/card';
import { PageHeaderComponent } from '@app/shared/components/page-header/page-header';
import { SummaryCardComponent } from '@app/shared/components/summary-card/summary-card';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    SummaryCardComponent,
    PageHeaderComponent,
    CardComponent,
  ],
  templateUrl: './super-admin-dashboard.html',
  styleUrl: './super-admin-dashboard.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SuperAdminDashboardComponent implements OnInit, OnDestroy {
  private readonly chartWidth = 720;
  private readonly chartHeight = 270;
  private readonly chartPadding = { top: 18, right: 16, bottom: 42, left: 62 };
  dashboard: SuperAdminDashboard | null = null;
  revenueAnalytics: SuperAdminRevenueAnalytics | null = null;
  isLoading = false;
  isRefreshing = false;
  hasError = false;
  errorMessage = '';
  isRevenueLoading = false;
  revenueError = '';
  selectedMonths = 6;
  readonly monthOptions = [3, 6, 12];
  lastUpdated: Date | null = null;

  private readonly destroy$ = new Subject<void>();
  private request?: Subscription;
  private revenueRequest?: Subscription;

  constructor(
    private readonly dashboardService: SuperAdminDashboardService,
    private readonly cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.load();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.request?.unsubscribe();
    this.revenueRequest?.unsubscribe();
  }

  get summaryCards(): SummaryCardData[] {
    const summary = this.dashboard?.summary;
    if (!summary) return [];

    const schoolChange = summary.totalSchools.percentageChange;
    return [
      {
        label: 'Total Schools',
        value: this.formatNumber(summary.totalSchools.total),
        caption: schoolChange === null
          ? 'Comparison unavailable'
          : `${this.formatSigned(schoolChange)} vs previous period`,
        captionTone: schoolChange === null ? 'neutral' : schoolChange >= 0 ? 'positive' : 'negative',
      },
      {
        label: 'Active Students',
        value: this.formatNumber(summary.activeStudents.total),
        caption: this.comparisonCaption(summary.activeStudents),
        captionTone: this.comparisonTone(summary.activeStudents.percentageChange),
      },
      {
        label: 'Total Teachers',
        value: this.formatNumber(summary.totalTeachers.total),
        caption: this.comparisonCaption(summary.totalTeachers),
        captionTone: this.comparisonTone(summary.totalTeachers.percentageChange),
      },
      {
        label: 'Expiring Subscriptions',
        value: this.formatNumber(summary.expiringSubscriptions.total),
        caption: `${this.formatNumber(summary.expiringSubscriptions.urgent)} urgent · within ${summary.expiringSubscriptions.urgentWithinDays} days`,
        accent: summary.expiringSubscriptions.urgent > 0 ? 'warning' : undefined,
      },
      {
        label: 'Open Complaints',
        value: this.formatNumber(summary.openComplaints.total),
        caption: `${this.formatNumber(summary.openComplaints.critical)} critical`,
        accent: summary.openComplaints.critical > 0 ? 'danger' : undefined,
      },
      {
        label: 'Total Announcements',
        value: this.formatNumber(this.announcementCount),
        caption: 'Platform announcements',
      },
    ];
  }

  get announcementCount(): number | null {
    const value = this.dashboard?.summary.totalAnnouncements;
    return typeof value === 'number' ? value : value?.total ?? null;
  }

  get recentlyAddedSchools(): SuperAdminDashboardSchool[] {
    return this.dashboard?.recentlyAddedSchools ?? [];
  }

  get demoRequests(): SuperAdminDashboardDemoRequest[] {
    return this.dashboard?.demoRequests ?? [];
  }

  selectedDemoRequest: SuperAdminDashboardDemoRequest | null = null;

  get expiringSubscriptions(): SuperAdminDashboard['expiringSubscriptions'] {
    return [...(this.dashboard?.expiringSubscriptions ?? [])].sort((a, b) => {
      const byDaysRemaining = a.daysRemaining - b.daysRemaining;
      return byDaysRemaining || a.schoolId - b.schoolId;
    });
  }

  load(): void {
    this.request?.unsubscribe();
    this.isLoading = !this.dashboard;
    this.isRefreshing = !!this.dashboard;
    this.hasError = false;
    this.errorMessage = '';
    this.loadRevenueAnalytics();

    this.request = this.dashboardService.getDashboard()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.dashboard = response.data;
          this.isLoading = false;
          this.isRefreshing = false;
          this.lastUpdated = new Date();
          this.cdr.markForCheck();
        },
        error: (error: unknown) => {
          this.isLoading = false;
          this.isRefreshing = false;
          this.hasError = true;
          this.errorMessage = getHttpErrorMessage(error);
          this.cdr.markForCheck();
        },
      });
  }

  loadRevenueAnalytics(months = this.selectedMonths): void {
    this.revenueRequest?.unsubscribe();
    this.selectedMonths = months;
    this.isRevenueLoading = true;
    this.revenueError = '';
    this.cdr.markForCheck();

    this.revenueRequest = this.dashboardService.getRevenueAnalytics(months)
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => {
          this.isRevenueLoading = false;
          this.cdr.markForCheck();
        }),
      )
      .subscribe({
        next: ({ data }) => {
          this.revenueAnalytics = data;
          this.revenueError = '';
          this.cdr.markForCheck();
        },
        error: (error: unknown) => {
          this.revenueError = getHttpErrorMessage(error);
          this.cdr.markForCheck();
        },
      });
  }

  onMonthsChange(event: Event): void {
    const months = Number((event.target as HTMLSelectElement).value);
    if (this.monthOptions.includes(months) && months !== this.selectedMonths) {
      this.loadRevenueAnalytics(months);
    }
  }

  get chartPoints(): {
    x: number;
    barX: number;
    barWidth: number;
    collectedY: number;
    collectedHeight: number;
    expectedY: number;
    available: boolean;
    partial: boolean;
    label: string;
    period: string;
    collected: number;
    expected: number;
  }[] {
    const points = this.revenueAnalytics?.trend ?? [];
    const availablePoints = points.filter((point) => point.available);
    const maximum = Math.max(
      0,
      ...availablePoints.flatMap((point) => [point.expected, point.collected]),
    ) || 1;
    const plotHeight = this.chartHeight - this.chartPadding.top - this.chartPadding.bottom;
    const plotWidth = this.chartWidth - this.chartPadding.left - this.chartPadding.right;
    const slotWidth = points.length ? plotWidth / points.length : 0;
    const barWidth = Math.min(28, slotWidth * 0.36);
    const baseline = this.chartHeight - this.chartPadding.bottom;

    return points.map((point, index) => {
      const x = this.chartPadding.left + slotWidth * (index + 0.5);
      const collectedHeight = point.available ? (point.collected / maximum) * plotHeight : 0;
      return {
        x,
        barX: x - barWidth / 2,
        barWidth,
        collectedY: baseline - collectedHeight,
        collectedHeight,
        expectedY: baseline - (point.expected / maximum) * plotHeight,
        available: point.available,
        partial: point.partial,
        label: point.label,
        period: point.period,
        collected: point.collected,
        expected: point.expected,
      };
    });
  }

  get expectedLinePath(): string {
    let path = '';
    let needsMove = true;
    for (const point of this.chartPoints) {
      if (!point.available) {
        needsMove = true;
        continue;
      }
      path += `${needsMove ? 'M' : 'L'}${point.x},${point.expectedY} `;
      needsMove = false;
    }
    return path.trim();
  }

  get chartGridLines(): { y: number; label: string }[] {
    const points = this.revenueAnalytics?.trend.filter((point) => point.available) ?? [];
    const maximum = Math.max(0, ...points.flatMap((point) => [point.expected, point.collected]));
    const plotHeight = this.chartHeight - this.chartPadding.top - this.chartPadding.bottom;
    const baseline = this.chartHeight - this.chartPadding.bottom;

    return [0, 1, 2, 3].map((step) => {
      const ratio = step / 3;
      const value = maximum * ratio;
      return {
        y: baseline - plotHeight * ratio,
        label: this.formatCompactCurrency(value),
      };
    });
  }

  get hasAvailableRevenuePoints(): boolean {
    return this.revenueAnalytics?.trend.some((point) => point.available) ?? false;
  }

  get hasUnavailableRevenuePoints(): boolean {
    return this.revenueAnalytics?.trend.some((point) => !point.available) ?? false;
  }

  get hasPartialRevenuePoints(): boolean {
    return this.revenueAnalytics?.trend.some((point) => point.partial) ?? false;
  }

  get collectionRateStyle(): string {
    const rate = this.revenueAnalytics?.summary.collectionRate;
    const degrees = rate === null || rate === undefined ? 0 : Math.max(0, Math.min(rate, 100)) * 3.6;
    return `--rate-angle: ${degrees}deg`;
  }

  formatNumber(value: number | null | undefined): string {
    if (value === null || value === undefined || !Number.isFinite(value)) return '—';
    return new Intl.NumberFormat('en-PK', { maximumFractionDigits: 0 }).format(value);
  }

  formatCurrency(value: number | null, currency: string): string {
    if (value === null || !Number.isFinite(value)) return 'Not available';
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(value);
  }

  formatCompactCurrency(value: number): string {
    const currency = this.revenueAnalytics?.currency;
    if (!currency) return '—';
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency,
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(value);
  }

  formatTrackingDate(value: string | null): string {
    if (!value) return 'Tracking start unavailable';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Tracking start unavailable';
    return `Tracking since ${new Intl.DateTimeFormat('en-PK', { dateStyle: 'medium' }).format(date)}`;
  }

  formatDateOnly(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Date unavailable';
    return new Intl.DateTimeFormat('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(date);
  }

  initials(name: string): string {
    return name.trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join('').toUpperCase();
  }

  planClass(plan: string): string {
    const normalized = plan.toLowerCase().replace(/[\s_-]/g, '');
    if (normalized.includes('premium')) return 'dashboard-badge--premium';
    if (normalized.includes('standard') || normalized.includes('advance')) {
      return 'dashboard-badge--standard';
    }
    if (normalized.includes('trial')) return 'dashboard-badge--trial';
    if (normalized.includes('basic')) return 'dashboard-badge--basic';
    return 'dashboard-badge--basic';
  }

  planLabel(plan: string): string {
    const normalized = plan.toLowerCase().replace(/[\s_-]/g, '');
    if (normalized.includes('trial')) return 'Free Trial';
    if (normalized === 'advance') return 'Advance';
    return plan.replace(/[_-]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
  }

  schoolStatusClass(status: string): string {
    switch (status.toLowerCase()) {
      case 'active':
      case 'approved':
        return 'dashboard-badge--success';
      case 'trial':
      case 'pending':
        return 'dashboard-badge--trial';
      case 'blocked':
      case 'inactive':
      case 'rejected':
        return 'dashboard-badge--danger';
      default:
        return 'dashboard-badge--neutral';
    }
  }

  demoStatusLabel(status: string): string {
    switch (status.toLowerCase()) {
      case 'new':
        return 'New';
      case 'contacted':
        return 'Contacted';
      case 'converted':
        return 'Converted';
      case 'rejected':
        return 'Rejected';
      default:
        return status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
    }
  }

  demoStatusClass(status: string): string {
    switch (status.toLowerCase()) {
      case 'new':
        return 'dashboard-badge--trial';
      case 'contacted':
        return 'dashboard-badge--standard';
      case 'converted':
        return 'dashboard-badge--success';
      case 'rejected':
        return 'dashboard-badge--danger';
      default:
        return 'dashboard-badge--neutral';
    }
  }

  openDemoRequest(request: SuperAdminDashboardDemoRequest): void {
    this.selectedDemoRequest = request;
  }

  closeDemoRequest(): void {
    this.selectedDemoRequest = null;
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeDemoRequest();
  }

  formatPercentage(value: number | null): string {
    if (value === null || !Number.isFinite(value)) return 'Not available';
    return `${new Intl.NumberFormat('en-PK', { maximumFractionDigits: 2 }).format(value)}%`;
  }

  formatSigned(value: number): string {
    const sign = value > 0 ? '+' : '';
    return `${sign}${new Intl.NumberFormat('en-PK', { maximumFractionDigits: 2 }).format(value)}%`;
  }

  formatDate(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Date unavailable';
    return new Intl.DateTimeFormat('en-PK', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date);
  }

  private comparisonCaption(metric: { percentageChange?: number | null }): string {
    if (metric.percentageChange === null || metric.percentageChange === undefined) {
      return 'Comparison unavailable';
    }
    return `${this.formatSigned(metric.percentageChange)} vs previous period`;
  }

  private comparisonTone(value: number | null | undefined): SummaryCardData['captionTone'] {
    if (value === null || value === undefined) return 'neutral';
    return value >= 0 ? 'positive' : 'negative';
  }
}
