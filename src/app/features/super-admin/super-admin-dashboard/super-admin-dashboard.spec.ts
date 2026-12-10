import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { SuperAdminDashboard } from '@app/core/models/super-admin-dashboard.model';
import { SuperAdminRevenueAnalytics } from '@app/core/models/super-admin-revenue.model';
import { SuperAdminDashboardService } from '@app/core/services/super-admin-dashboard.service';
import { SuperAdminDashboardComponent } from './super-admin-dashboard';

const DASHBOARD: SuperAdminDashboard = {
  summary: {
    totalSchools: { total: 14, previousPeriodTotal: 10, percentageChange: 40 },
    activeStudents: { total: 120, previousPeriodTotal: null, percentageChange: null },
    totalTeachers: { total: 18, previousPeriodTotal: null, percentageChange: null },
    expiringSubscriptions: { total: 3, urgent: 1, expiringWithinDays: 30, urgentWithinDays: 7 },
    openComplaints: { total: 5, critical: 2 },
    totalAnnouncements: { total: 10 },
  },
  revenueAnalytics: {
    available: false,
    currentMonthRevenue: null,
    currency: 'PKR',
    trend: [],
    reason: 'No payment ledger.',
  },
  feeCollection: {
    available: true,
    rate: null,
    collected: 100,
    expected: 0,
    currency: 'PKR',
    period: { from: '2026-10-01', toExclusive: '2026-11-01' },
    definition: 'Fee records due this month.',
  },
  recentActivity: [{
    id: 'activity-1',
    type: 'PLATFORM_ACTIVITY',
    message: 'A platform record was updated',
    createdAt: '2026-10-31T12:00:00.000Z',
    metadata: { privateValue: 'must not render' },
  }],
  expiringSubscriptions: [
    { schoolId: 2, schoolName: 'Later School', plan: 'basic', planName: 'Basic', expiresAt: '2026-11-10T00:00:00.000Z', daysRemaining: 10, isUrgent: false },
    { schoolId: 1, schoolName: 'Soon School', plan: 'premium', planName: 'Premium', expiresAt: '2026-11-02T00:00:00.000Z', daysRemaining: 2, isUrgent: true },
  ],
  recentlyAddedSchools: [{
    schoolId: 12,
    schoolName: 'Green Valley School',
    city: 'Lahore',
    plan: 'premium',
    status: 'approved',
    addedAt: '2026-12-10T10:30:00.000Z',
  }],
  demoRequests: [{
    id: 'demo-1',
    name: 'Ahmed Khan',
    email: 'ahmed@example.com',
    phone: '+923001234567',
    instituteName: 'Green Valley School',
    comment: 'Interested in the Premium plan',
    status: 'new',
    createdAt: '2026-12-10T11:00:00.000Z',
  }],
  definitions: { revenue: 'No payment ledger.' },
};

const REVENUE: SuperAdminRevenueAnalytics = {
  summary: { expected: 600, collected: 400, collectionRate: 66.67, assignmentCount: 3 },
  trend: [
    {
      period: '2026-07',
      label: 'Jul',
      available: false,
      partial: false,
      expected: 0,
      collected: 0,
      collectionRate: null,
      assignmentCount: 0,
    },
    {
      period: '2026-08',
      label: 'Aug',
      available: true,
      partial: false,
      expected: 300,
      collected: 200,
      collectionRate: 66.67,
      assignmentCount: 1,
    },
    {
      period: '2026-09',
      label: 'Sep',
      available: true,
      partial: true,
      expected: 300,
      collected: 200,
      collectionRate: 66.67,
      assignmentCount: 2,
    },
  ],
  currency: 'PKR',
  trackingStartedAt: '2026-08-01T00:00:00.000Z',
};

describe('SuperAdminDashboardComponent', () => {
  let getRevenueAnalytics: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    getRevenueAnalytics = vi.fn(() => of({ data: REVENUE }));
    TestBed.configureTestingModule({
      imports: [SuperAdminDashboardComponent],
      providers: [provideRouter([]), {
        provide: SuperAdminDashboardService,
        useValue: {
          getDashboard: () => of({ data: DASHBOARD }),
          getRevenueAnalytics,
        },
      }],
    });
  });

  it('renders real summary data without treating null comparisons as zero', () => {
    const fixture = TestBed.createComponent(SuperAdminDashboardComponent);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('14');
    expect(text).toContain('120');
    expect(text).toContain('Comparison unavailable');
    expect(text).toContain('Package Collection Rate');
    expect(text).toContain('66.67%');
    expect(text).toContain('Total Announcements');
    expect(text).toContain('10');
    expect(text).not.toContain('NaN');
  });

  it('does not render unavailable months as zero-value revenue bars', () => {
    const fixture = TestBed.createComponent(SuperAdminDashboardComponent);
    fixture.detectChanges();

    const bars = fixture.nativeElement.querySelectorAll('.revenue-chart__collected-bar');
    expect(bars.length).toBe(2);
    expect(fixture.nativeElement.textContent).toContain('Not tracked');
    expect(fixture.nativeElement.textContent).toContain('Partial month');
  });

  it('explains null package collection rates as insufficient data', () => {
    getRevenueAnalytics.mockReturnValue(of({
      data: { ...REVENUE, summary: { ...REVENUE.summary, collectionRate: null } },
    }));
    const fixture = TestBed.createComponent(SuperAdminDashboardComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Not enough data yet');
  });

  it('reloads revenue data with the selected month range', () => {
    const component = TestBed.createComponent(SuperAdminDashboardComponent).componentInstance;

    component.loadRevenueAnalytics(12);

    expect(getRevenueAnalytics).toHaveBeenLastCalledWith(12);
    expect(component.selectedMonths).toBe(12);
  });

  it('renders recent school and demo request records from the dashboard response', () => {
    const fixture = TestBed.createComponent(SuperAdminDashboardComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Green Valley School');
    expect(fixture.nativeElement.textContent).toContain('Lahore');
    expect(fixture.nativeElement.textContent).toContain('Premium');
    expect(fixture.nativeElement.textContent).toContain('Ahmed Khan');
    expect(fixture.nativeElement.textContent).toContain('New');
  });

  it('opens the demo request detail with email and phone links', () => {
    const fixture = TestBed.createComponent(SuperAdminDashboardComponent);
    fixture.detectChanges();
    const viewButton = fixture.nativeElement.querySelector('.demo-preview__view') as HTMLButtonElement;
    viewButton.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('a[href="mailto:ahmed@example.com"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('a[href="tel:+923001234567"]')).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('Interested in the Premium plan');
  });

  it('orders subscriptions by nearest expiry', () => {
    const component = TestBed.createComponent(SuperAdminDashboardComponent).componentInstance;
    component.dashboard = DASHBOARD;

    expect(component.expiringSubscriptions.map((item) => item.schoolName))
      .toEqual(['Soon School', 'Later School']);
  });

  it('does not expose private activity metadata in the dashboard', () => {
    const fixture = TestBed.createComponent(SuperAdminDashboardComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).not.toContain('must not render');
  });
});
