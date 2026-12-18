import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  ADMIN_DASHBOARD_MOCK,
  DashboardAnnouncement,
  DashboardComplaint,
  DashboardStat,
  FeeMonth,
  FeeStatusItem,
  FeeSummaryItem,
  QuickAction,
} from './admin-dashboard.mock';

type ChartPeriod = 'Monthly' | 'Quarterly' | 'Yearly';

interface StatView extends DashboardStat {
  sparkline: string;
}

interface ChartMonthView extends FeeMonth {
  collectedPct: number;
  pendingPct: number;
  collectedLabel: string;
}

interface DonutSegment {
  tone: FeeStatusItem['tone'];
  dashArray: string;
  dashOffset: number;
}

const CHART_MAX_MILLIONS = 2;
const SPARK_WIDTH = 80;
const SPARK_HEIGHT = 28;
const DONUT_RADIUS = 48;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;
const DONUT_GAP = 2;

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './admin-dashboard.html',
  styleUrl: './admin-dashboard.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminDashboardComponent {
  // TODO: replace ADMIN_DASHBOARD_MOCK with AdminDashboardService data once the API is ready.
  private readonly data = ADMIN_DASHBOARD_MOCK;

  readonly adminName = this.data.adminName;
  readonly greeting = this.getGreeting();
  readonly periods: ChartPeriod[] = ['Monthly', 'Quarterly', 'Yearly'];
  activePeriod: ChartPeriod = 'Monthly';

  readonly stats: StatView[] = this.data.stats.map((stat) => ({
    ...stat,
    sparkline: this.buildSparkline(stat.trend),
  }));

  readonly feeSummary: FeeSummaryItem[] = this.data.feeSummary;

  readonly chartTicks = [
    { label: '2M', position: 100 },
    { label: '1.5M', position: 75 },
    { label: '1M', position: 50 },
    { label: '0.5M', position: 25 },
  ];

  readonly chartMonths: ChartMonthView[] = this.data.feeMonths.map((month) => ({
    ...month,
    collectedPct: (month.collected / CHART_MAX_MILLIONS) * 100,
    pendingPct: (month.pending / CHART_MAX_MILLIONS) * 100,
    collectedLabel: `${month.collected.toFixed(2)}M`,
  }));

  readonly feeStatusMonth = this.data.feeStatusMonth;
  readonly feeStatus: FeeStatusItem[] = this.data.feeStatus;
  readonly donutRadius = DONUT_RADIUS;
  readonly collectedPercent = this.getCollectedPercent();
  readonly donutSegments: DonutSegment[] = this.buildDonutSegments();

  readonly complaints: DashboardComplaint[] = this.data.complaints;
  readonly announcements: DashboardAnnouncement[] = this.data.announcements;
  readonly quickActions: QuickAction[] = this.data.quickActions;

  setPeriod(period: ChartPeriod): void {
    this.activePeriod = period;
  }

  formatPkr(amount: number): string {
    return `Rs ${amount.toLocaleString('en-PK')}`;
  }

  private getGreeting(): string {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }

  private buildSparkline(values: number[]): string {
    const min = Math.min(...values);
    const range = Math.max(...values) - min || 1;
    const step = SPARK_WIDTH / (values.length - 1);
    return values
      .map((value, index) => {
        const x = (index * step).toFixed(1);
        const y = (SPARK_HEIGHT - ((value - min) / range) * (SPARK_HEIGHT - 4) - 2).toFixed(1);
        return `${x},${y}`;
      })
      .join(' ');
  }

  private getTotalFees(): number {
    return this.feeStatus.reduce((sum, item) => sum + item.amount, 0);
  }

  private getCollectedPercent(): number {
    const paid = this.data.feeStatus.find((item) => item.tone === 'paid')?.amount ?? 0;
    const total = this.data.feeStatus.reduce((sum, item) => sum + item.amount, 0);
    return total ? Math.round((paid / total) * 100) : 0;
  }

  private buildDonutSegments(): DonutSegment[] {
    const total = this.getTotalFees();
    let offset = 0;
    return this.data.feeStatus.map((item) => {
      const length = total ? (item.amount / total) * DONUT_CIRCUMFERENCE : 0;
      const segment: DonutSegment = {
        tone: item.tone,
        dashArray: `${Math.max(length - DONUT_GAP, 0)} ${DONUT_CIRCUMFERENCE}`,
        dashOffset: -offset,
      };
      offset += length;
      return segment;
    });
  }
}
