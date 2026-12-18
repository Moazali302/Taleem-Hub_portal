import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription } from 'rxjs';
import { AdminFeesService, FeeRecord, FeeSummary } from '@app/core/services/admin-fees.service';
import { ToastService } from '@app/core/services/toast.service';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';
import { downloadCsv } from '@app/shared/utlis/csv-export.util';

interface CollectionMonth {
  label: string;
  collected: number;
}

interface FeeStatusSlice {
  label: string;
  value: number;
  percent: number;
  tone: 'paid' | 'pending' | 'overdue';
}

const SAMPLE_COLLECTION_TREND: CollectionMonth[] = [
  { label: 'Jul', collected: 1_500_000 },
  { label: 'Aug', collected: 1_590_000 },
  { label: 'Sep', collected: 1_470_000 },
  { label: 'Oct', collected: 1_660_000 },
  { label: 'Nov', collected: 1_720_000 },
  { label: 'Dec', collected: 1_690_000 },
];

const SAMPLE_CLASS_COLLECTION = [
  { name: '6-A', percent: 91 },
  { name: '7-A', percent: 84 },
  { name: '8-A', percent: 78 },
  { name: '10-A', percent: 66 },
  { name: '9-B', percent: 58 },
];

const SAMPLE_FEE_STATUS = [
  { label: 'Paid', percent: 72, tone: 'paid' as const },
  { label: 'Pending', percent: 15, tone: 'pending' as const },
  { label: 'Overdue', percent: 13, tone: 'overdue' as const },
];

const CHART_LEFT = 42;
const CHART_RIGHT = 440;
const CHART_TOP = 28;
const CHART_BOTTOM = 160;
const CHART_MAX = 2_000_000;

@Component({
  selector: 'app-admin-analytics',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './admin-analytics.html',
  styleUrl: './admin-analytics.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminAnalyticsComponent implements OnInit {
  readonly month = signal(currentMonthValue());
  readonly summary = signal<FeeSummary | null>(null);
  readonly fees = signal<FeeRecord[]>([]);
  readonly isLoading = signal(false);
  readonly isSummaryLoading = signal(false);
  readonly isExporting = signal(false);
  readonly summaryError = signal('');
  readonly feesError = signal('');
  readonly collectingFeeId = signal<string | null>(null);

  readonly monthLabel = computed(() => {
    const date = new Date(`${this.month()}-01T00:00:00`);
    return Number.isNaN(date.getTime())
      ? this.month()
      : new Intl.DateTimeFormat('en-PK', { month: 'long', year: 'numeric' }).format(date);
  });
  readonly collectionRate = computed(() => {
    const summary = this.summary();
    if (!summary) return 0;
    const total = summary.collected + summary.pending;
    return total > 0 ? Math.round((summary.collected / total) * 100) : 0;
  });
  readonly pendingFees = computed(() =>
    this.fees().filter((fee) => fee.status !== 'Paid').slice(0, 4),
  );
  readonly trendMonths = computed(() => {
    const [yearText, monthText] = this.month().split('-');
    const date = new Date(Number(yearText), Number(monthText) - 1, 1);
    return SAMPLE_COLLECTION_TREND.map((item, index) => {
      const monthDate = new Date(date.getFullYear(), date.getMonth() - 5 + index, 1);
      return {
        ...item,
        label: new Intl.DateTimeFormat('en', { month: 'short' }).format(monthDate),
      };
    });
  });
  readonly trendPoints = computed(() => this.trendMonths().map((item, index) => {
    const x = CHART_LEFT + (index * (CHART_RIGHT - CHART_LEFT)) / 5;
    const y = CHART_BOTTOM - (item.collected / CHART_MAX) * (CHART_BOTTOM - CHART_TOP);
    return { ...item, x, y };
  }));
  readonly trendLine = computed(() =>
    this.trendPoints().map((point) => `${point.x},${point.y}`).join(' '),
  );
  readonly trendArea = computed(() => {
    const points = this.trendPoints();
    if (points.length === 0) return '';
    return `M ${points[0].x},${CHART_BOTTOM} ` +
      points.map((point) => `L ${point.x},${point.y}`).join(' ') +
      ` L ${points[points.length - 1].x},${CHART_BOTTOM} Z`;
  });
  readonly feeStatusSlices = computed(() => {
    const records = this.fees();
    if (records.length === 0) return SAMPLE_FEE_STATUS.map((item) => ({
      ...item,
      value: item.percent,
    }));

    const totals = records.reduce(
      (result, fee) => {
        const balance = Math.max(fee.amountDue - fee.amountPaid, 0);
        if (fee.status === 'Paid') result.paid += fee.amountPaid;
        else if (fee.status === 'Overdue') result.overdue += balance;
        else result.pending += balance;
        return result;
      },
      { paid: 0, pending: 0, overdue: 0 },
    );
    const total = totals.paid + totals.pending + totals.overdue;
    if (total <= 0) return SAMPLE_FEE_STATUS.map((item) => ({ ...item, value: item.percent }));

    return [
      { label: 'Paid', value: totals.paid, percent: Math.round((totals.paid / total) * 100), tone: 'paid' as const },
      { label: 'Pending', value: totals.pending, percent: Math.round((totals.pending / total) * 100), tone: 'pending' as const },
      { label: 'Overdue', value: totals.overdue, percent: Math.round((totals.overdue / total) * 100), tone: 'overdue' as const },
    ];
  });
  readonly feeStatusGradient = computed(() => {
    let offset = 0;
    const stops = this.feeStatusSlices().map((slice) => {
      const start = offset;
      offset += slice.percent;
      return `${this.statusColor(slice.tone)} ${start}% ${offset}%`;
    });
    return `conic-gradient(${stops.join(', ')})`;
  });
  readonly paidPercent = computed(() => this.feeStatusSlices()
    .find((slice) => slice.tone === 'paid')?.percent ?? 0);

  private readonly destroyRef = inject(DestroyRef);
  private readonly feesService = inject(AdminFeesService);
  private readonly toaster = inject(ToastService);
  private summaryRequest?: Subscription;
  private feesRequest?: Subscription;

  ngOnInit(): void {
    this.loadData();
  }

  onMonthChange(month: string): void {
    if (!isMonthValue(month) || month === this.month()) return;
    this.month.set(month);
    this.loadData();
  }

  loadData(): void {
    this.loadSummary();
    this.loadFees();
  }

  loadSummary(): void {
    this.summaryRequest?.unsubscribe();
    this.isSummaryLoading.set(true);
    this.summary.set(null);
    this.summaryError.set('');
    this.summaryRequest = this.feesService.getSummary(this.month())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.summary.set(response.data);
          this.isSummaryLoading.set(false);
        },
        error: (error: unknown) => {
          this.summary.set(null);
          this.isSummaryLoading.set(false);
          this.summaryError.set(getHttpErrorMessage(error));
          this.toaster.error(`Unable to load fee summary: ${this.summaryError()}`);
        },
      });
  }

  loadFees(): void {
    this.feesRequest?.unsubscribe();
    this.isLoading.set(true);
    this.fees.set([]);
    this.feesError.set('');
    this.feesRequest = this.feesService.getFees({
      month: this.month(),
      status: '',
      search: '',
      page: 1,
      limit: 100,
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.fees.set(response.data.items);
          this.isLoading.set(false);
        },
        error: (error: unknown) => {
          this.fees.set([]);
          this.isLoading.set(false);
          this.feesError.set(getHttpErrorMessage(error));
          this.toaster.error(`Unable to load fee records: ${this.feesError()}`);
        },
      });
  }

  collectFee(fee: FeeRecord): void {
    if (this.collectingFeeId()) return;
    const amount = fee.amountDue - fee.amountPaid;
    if (amount <= 0) return;

    this.collectingFeeId.set(fee.id);
    this.feesService.submitPayment(fee.id, amount, 'cash')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.collectingFeeId.set(null);
          this.toaster.success(`Payment collected from ${fee.studentName}.`);
          this.loadData();
        },
        error: (error: unknown) => {
          this.collectingFeeId.set(null);
          this.toaster.error(`Unable to collect payment: ${getHttpErrorMessage(error)}`);
        },
      });
  }

  formatPkr(amount: number): string {
    return `Rs ${amount.toLocaleString('en-PK', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    })}`;
  }

  formatDueDate(value: string | null): string {
    if (!value) return '—';
    const date = new Date(value.includes('T') ? value : `${value}T00:00:00`);
    return Number.isNaN(date.getTime())
      ? value
      : new Intl.DateTimeFormat('en-PK', { day: '2-digit', month: 'short' }).format(date);
  }

  dueStatus(fee: FeeRecord): string {
    if (!fee.dueDate) return fee.status;
    const dueDate = new Date(fee.dueDate.includes('T') ? fee.dueDate : `${fee.dueDate}T00:00:00`);
    if (Number.isNaN(dueDate.getTime())) return fee.status;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const days = Math.ceil((dueDate.getTime() - today.getTime()) / 86_400_000);
    if (fee.status === 'Overdue') return `Late · ${Math.max(1, Math.abs(days))}d`;
    if (days >= 0) return `Due in ${days}d`;
    return fee.status;
  }

  statusClass(fee: FeeRecord): string {
    return fee.status === 'Overdue' ? 'analytics__due--late' : 'analytics__due--soon';
  }

  balance(fee: FeeRecord): number {
    return Math.max(fee.amountDue - fee.amountPaid, 0);
  }

  downloadReport(): void {
    if (this.isExporting() || this.fees().length === 0) return;
    this.isExporting.set(true);
    try {
      downloadCsv(`fees-analytics-${this.month()}.csv`, [
        { header: 'Student', value: (fee) => fee.studentName },
        { header: 'Class', value: (fee) => fee.className },
        { header: 'Due date', value: (fee) => fee.dueDate ?? '' },
        { header: 'Amount due', value: (fee) => fee.amountDue },
        { header: 'Amount paid', value: (fee) => fee.amountPaid },
        { header: 'Balance', value: (fee) => Math.max(fee.amountDue - fee.amountPaid, 0) },
        { header: 'Status', value: (fee) => fee.status },
      ], this.fees());
      this.toaster.success('Fee analytics report downloaded.');
    } finally {
      this.isExporting.set(false);
    }
  }

  classCollection(): typeof SAMPLE_CLASS_COLLECTION {
    return SAMPLE_CLASS_COLLECTION;
  }

  private statusColor(tone: FeeStatusSlice['tone']): string {
    switch (tone) {
      case 'paid': return '#172d6c';
      case 'pending': return '#f2b400';
      case 'overdue': return '#e85042';
    }
  }
}

function currentMonthValue(): string {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function isMonthValue(value: string): boolean {
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  return !!match && Number(match[2]) >= 1 && Number(match[2]) <= 12;
}
