import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { DatePipe, formatDate } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription } from 'rxjs';
import { StudentAttendanceService } from '@app/core/services/student-attendance.service';
import {
  AttendanceRegister,
  AttendanceRegisterDetail,
  AttendanceStatus,
} from '@app/core/models/student-attendance.model';
import { downloadCsv } from '@app/shared/utlis/csv-export.util';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';
import { classLabel } from '../../schedules/schedule.utils';

type RegisterFilter = 'All' | 'Submitted' | 'Pending';

interface RegisterRow extends AttendanceRegister {
  id: string;
  label: string;
  /** Present %, null until the register is submitted. */
  rate: number | null;
}

const PAGE_SIZE = 8;
const LOW_ATTENDANCE_PERCENT = 85;

/** Registers submitted by teachers for one day. Read-only for the admin. */
@Component({
  selector: 'app-class-attendance',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './class-attendance.html',
  styleUrl: '../admin-attendance.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClassAttendanceComponent {
  private readonly attendanceService = inject(StudentAttendanceService);
  private readonly destroyRef = inject(DestroyRef);

  /** "YYYY-MM-DD" */
  readonly date = input.required<string>();

  readonly filters: RegisterFilter[] = ['All', 'Submitted', 'Pending'];
  readonly lowAttendancePercent = LOW_ATTENDANCE_PERCENT;
  readonly statusLabels: Record<AttendanceStatus, string> = {
    present: 'Present',
    absent: 'Absent',
    leave: 'Leave',
  };

  readonly registers = signal<RegisterRow[]>([]);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');
  readonly searchTerm = signal('');
  readonly filter = signal<RegisterFilter>('All');
  readonly page = signal(1);

  readonly selectedId = signal('');
  readonly detail = signal<AttendanceRegisterDetail | null>(null);
  readonly detailError = signal('');
  readonly isRegisterOpen = signal(false);

  readonly selected = computed(() => this.registers().find(({ id }) => id === this.selectedId()));
  readonly notPresent = computed(
    () => this.detail()?.students.filter(({ status }) => status && status !== 'present') ?? [],
  );

  readonly filteredRegisters = computed(() => {
    const search = this.searchTerm().trim().toLowerCase();
    return this.registers().filter(({ label, teacherName, subject, registerId }) => {
      const matchesSearch = `${label} ${teacherName} ${subject}`.toLowerCase().includes(search);
      const matchesFilter =
        this.filter() === 'All' || (registerId ? 'Submitted' : 'Pending') === this.filter();
      return matchesSearch && matchesFilter;
    });
  });
  readonly pages = computed(() =>
    Array.from({ length: Math.max(1, Math.ceil(this.filteredRegisters().length / PAGE_SIZE)) }, (_, i) => i + 1),
  );
  readonly visibleRegisters = computed(() =>
    this.filteredRegisters().slice((this.page() - 1) * PAGE_SIZE, this.page() * PAGE_SIZE),
  );
  readonly rangeLabel = computed(() => {
    const total = this.filteredRegisters().length;
    const first = total ? (this.page() - 1) * PAGE_SIZE + 1 : 0;
    return `Showing ${first} to ${Math.min(this.page() * PAGE_SIZE, total)} of ${total}`;
  });

  readonly summary = computed(() => {
    const registers = this.registers();
    const submitted = registers.filter(({ registerId }) => registerId);
    const present = submitted.reduce((sum, register) => sum + (register.present ?? 0), 0);
    const marked = submitted.reduce((sum, register) => sum + markedCount(register), 0);

    return {
      total: registers.length,
      submitted: submitted.length,
      submittedPercent: percent(submitted.length, registers.length),
      pending: registers.length - submitted.length,
      present,
      marked,
      presentPercent: percent(present, marked),
      low: submitted.filter(({ rate }) => rate !== null && rate < LOW_ATTENDANCE_PERCENT).length,
    };
  });

  private listRequest?: Subscription;
  private detailRequest?: Subscription;

  constructor() {
    effect(() => {
      this.date();
      untracked(() => this.loadRegisters());
    });
  }

  loadRegisters(): void {
    this.listRequest?.unsubscribe();
    this.clearSelection();
    this.registers.set([]);
    this.page.set(1);
    this.errorMessage.set('');
    this.isLoading.set(true);

    this.listRequest = this.attendanceService
      .getAttendanceRegisters(this.date())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => {
          const rows = data.items.map(toRow);
          this.registers.set(rows);
          this.isLoading.set(false);
          const first = rows.find(({ registerId }) => registerId) ?? rows[0];
          if (first) this.select(first);
        },
        error: (error: unknown) => {
          this.isLoading.set(false);
          this.errorMessage.set(getHttpErrorMessage(error, 'Unable to load class attendance.'));
        },
      });
  }

  select(register: RegisterRow): void {
    if (register.id === this.selectedId() && this.detail()) return;
    this.clearSelection();
    this.selectedId.set(register.id);
    if (!register.registerId) return;

    this.detailRequest = this.attendanceService
      .getAttendanceRegister({
        classId: register.classId,
        date: this.date(),
        startTime: register.startTime,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ data }) => this.detail.set(data),
        error: (error: unknown) =>
          this.detailError.set(getHttpErrorMessage(error, 'Unable to load this register.')),
      });
  }

  setSearch(value: string): void {
    this.searchTerm.set(value);
    this.page.set(1);
  }

  setFilter(filter: RegisterFilter): void {
    this.filter.set(filter);
    this.page.set(1);
  }

  /** Exports the rows matching the current search and filter. */
  exportReport(): void {
    downloadCsv(
      `class-attendance-${this.date()}.csv`,
      [
        { header: 'Class', value: (row: RegisterRow) => row.label },
        { header: 'Period', value: (row: RegisterRow) => `${row.startTime} - ${row.endTime}` },
        { header: 'Subject', value: (row: RegisterRow) => row.subject },
        { header: 'Teacher', value: (row: RegisterRow) => row.teacherName },
        {
          header: 'Submitted',
          value: (row: RegisterRow) =>
            row.submittedAt ? formatDate(row.submittedAt, 'd MMM y h:mm a', 'en-US') : 'Pending',
        },
        { header: 'Present', value: (row: RegisterRow) => row.present ?? '—' },
        { header: 'Absent', value: (row: RegisterRow) => row.absent ?? '—' },
        { header: 'Leave', value: (row: RegisterRow) => row.leave ?? '—' },
        { header: 'Attendance rate', value: (row: RegisterRow) => (row.rate === null ? '—' : `${row.rate}%`) },
      ],
      this.filteredRegisters(),
    );
  }

  private clearSelection(): void {
    this.detailRequest?.unsubscribe();
    this.selectedId.set('');
    this.detail.set(null);
    this.detailError.set('');
    this.isRegisterOpen.set(false);
  }
}

function toRow(register: AttendanceRegister): RegisterRow {
  return {
    ...register,
    id: `${register.classId}|${register.startTime}`,
    label: classLabel(register.className, register.section),
    rate: register.registerId ? percent(register.present ?? 0, markedCount(register)) : null,
  };
}

function markedCount({ present, absent, leave }: AttendanceRegister): number {
  return (present ?? 0) + (absent ?? 0) + (leave ?? 0);
}

function percent(part: number, total: number): number {
  return total ? Math.round((part / total) * 100) : 0;
}
