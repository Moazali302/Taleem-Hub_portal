import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { formatDate } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ColDef, GridApi, SortChangedEvent } from 'ag-grid-community';
import { Subject, Subscription, debounceTime, distinctUntilChanged, finalize, map } from 'rxjs';
import { ButtonComponent } from '@shared/components/button/button.component';
import { StatCardComponent } from '@app/shared/components/stat-card/stat-card';
import { StatCardData } from '@app/shared/components/stat-card/stat-card-model';
import {
  AgGridTableComponent,
  COMPACT_ROW_HEIGHT,
} from '@app/shared/components/ag-grid-table/ag-grid-table';
import {
  RowActionsCellRendererComponent,
  RowActionsParams,
} from '@app/shared/components/data-grid/rowaction';
import { AdminSchedulesService } from '@app/core/services/admin-schedules.service';
import { AdminStudentsService } from '@app/core/services/admin-students.service';
import { AdminTeachersService } from '@app/core/services/admin-teachers.service';
import { ToastService } from '@app/core/services/toast.service';
import { StudentClassOption } from '@app/core/models/student.model';
import {
  SCHEDULE_DAYS,
  SCHEDULE_DAY_LABELS,
  ScheduleDayCode,
  ScheduleListFilters,
  ScheduleListItem,
  ScheduleSortBy,
  ScheduleSortOrder,
} from '@app/core/models/schedule.model';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';
import { CsvColumn, downloadCsv } from '@app/shared/utlis/csv-export.util';
import {
  ScheduleSummary,
  classLabel,
  formatDays,
  formatTimeRange,
  naturalCompare,
  summarizeSchedules,
} from '../schedule.utils';

interface SortState {
  sortBy: ScheduleSortBy;
  sortOrder: ScheduleSortOrder;
}

interface TeacherOption {
  id: number;
  name: string;
}

const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];
const SEARCH_MAX_LENGTH = 100;

/** Rows arrive sorted from the API, so the grid must keep their order (comparator → 0). */
const SERVER_SORTED_COLUMN: ColDef<ScheduleListItem> = { sortable: true, comparator: () => 0 };

const formatEffectiveDate = (value: string): string =>
  value ? formatDate(value, 'dd MMM yyyy', 'en-US') : '—';

const CSV_COLUMNS: CsvColumn<ScheduleListItem>[] = [
  { header: 'Class', value: (row) => classLabel(row.className, row.section) },
  { header: 'Subject', value: (row) => row.subject },
  { header: 'Teacher', value: (row) => row.teacherName },
  { header: 'Days', value: (row) => formatDays(row.days) },
  { header: 'Time', value: (row) => formatTimeRange(row.startTime, row.endTime) },
  { header: 'Effective From', value: (row) => formatEffectiveDate(row.effectiveFrom) },
];

@Component({
  selector: 'app-schedule-listing',
  standalone: true,
  imports: [FormsModule, ButtonComponent, StatCardComponent, AgGridTableComponent],
  templateUrl: './schedule-listing.html',
  styleUrl: './schedule-listing.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ScheduleListingComponent {
  private readonly schedulesService = inject(AdminSchedulesService);
  private readonly studentsService = inject(AdminStudentsService);
  private readonly teachersService = inject(AdminTeachersService);
  private readonly toaster = inject(ToastService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly rowHeight = COMPACT_ROW_HEIGHT;
  readonly pageSizeOptions = PAGE_SIZE_OPTIONS;
  readonly searchMaxLength = SEARCH_MAX_LENGTH;
  readonly dayOptions = SCHEDULE_DAYS;
  readonly dayLabels = SCHEDULE_DAY_LABELS;
  readonly classLabel = classLabel;

  readonly schedules = signal<ScheduleListItem[]>([]);
  readonly page = signal(1);
  readonly limit = signal(PAGE_SIZE_OPTIONS[0]);
  readonly total = signal(0);
  readonly totalPages = signal(0);
  readonly isLoading = signal(false);
  readonly isExporting = signal(false);
  readonly errorMessage = signal('');

  readonly searchTerm = signal('');
  readonly classFilter = signal('');
  readonly teacherFilter = signal<number | null>(null);
  readonly dayFilter = signal<ScheduleDayCode | ''>('');
  readonly sort = signal<SortState | null>(null);

  readonly classOptions = signal<StudentClassOption[]>([]);
  readonly teacherOptions = signal<TeacherOption[]>([]);
  private readonly summary = signal<ScheduleSummary | null>(null);

  readonly firstResult = computed(() => (this.total() ? (this.page() - 1) * this.limit() + 1 : 0));
  readonly lastResult = computed(() => Math.min(this.page() * this.limit(), this.total()));
  readonly hasActiveFilters = computed(
    () => !!(this.searchTerm() || this.classFilter() || this.teacherFilter() !== null || this.dayFilter()),
  );

  readonly statCards = computed<StatCardData[]>(() => {
    const summary = this.summary();
    const totalClasses = this.classOptions().length;
    const classesValue = !summary ? '—' : totalClasses ? `${summary.classes} / ${totalClasses}` : summary.classes;

    return [
      { icon: '/svg/class-schedule.svg', label: 'Classes scheduled', value: classesValue, variant: 'purple' },
      { icon: '/svg/clipboard-list.svg', label: 'Subjects assigned', value: summary?.periods ?? '—', variant: 'info' },
      { icon: '/svg/teacher.svg', label: 'Teachers assigned', value: summary?.teachers ?? '—', variant: 'success' },
    ];
  });

  private readonly activeFilters = computed<ScheduleListFilters>(() => ({
    search: this.searchTerm() || undefined,
    classId: this.classFilter() || undefined,
    teacherId: this.teacherFilter() ?? undefined,
    day: this.dayFilter() || undefined,
    sortBy: this.sort()?.sortBy,
    sortOrder: this.sort()?.sortOrder,
  }));

  readonly columnDefs: ColDef<ScheduleListItem>[] = [
    {
      ...SERVER_SORTED_COLUMN,
      colId: 'class',
      headerName: 'Class',
      valueGetter: ({ data }) => (data ? classLabel(data.className, data.section) : ''),
      cellStyle: { fontWeight: '600', color: '#172b57' },
      flex: 0.8,
      minWidth: 100,
    },
    { ...SERVER_SORTED_COLUMN, colId: 'subject', field: 'subject', headerName: 'Subject', minWidth: 130 },
    { ...SERVER_SORTED_COLUMN, colId: 'teacher', field: 'teacherName', headerName: 'Teacher', minWidth: 150 },
    {
      colId: 'days',
      headerName: 'Days',
      sortable: false,
      valueGetter: ({ data }) => (data ? formatDays(data.days) : ''),
      minWidth: 140,
    },
    {
      ...SERVER_SORTED_COLUMN,
      colId: 'startTime',
      headerName: 'Time',
      valueGetter: ({ data }) => (data ? formatTimeRange(data.startTime, data.endTime) : ''),
      minWidth: 170,
    },
    {
      ...SERVER_SORTED_COLUMN,
      colId: 'effectiveFrom',
      field: 'effectiveFrom',
      headerName: 'Effective from',
      valueFormatter: ({ value }) => formatEffectiveDate(value),
      minWidth: 140,
    },
    {
      colId: 'actions',
      headerName: 'Actions',
      width: 96,
      flex: 0,
      sortable: false,
      resizable: false,
      pinned: 'right',
      cellRenderer: RowActionsCellRendererComponent,
      cellRendererParams: {
        viewLabel: 'View schedule',
        onView: (row: ScheduleListItem) => this.viewSchedule(row),
        onEdit: (row: ScheduleListItem) => this.editSchedule(row),
      } as Partial<RowActionsParams<ScheduleListItem>>,
    },
  ];

  private readonly searchChanges = new Subject<string>();
  private listRequest?: Subscription;

  constructor() {
    this.searchChanges
      .pipe(
        debounceTime(300),
        map((value) => value.trim()),
        distinctUntilChanged(),
        takeUntilDestroyed(),
      )
      .subscribe((search) => {
        this.searchTerm.set(search);
        this.reload();
      });

    this.loadSchedules();
    this.loadFilterOptions();
    this.loadSummary();
  }

  loadSchedules(): void {
    this.listRequest?.unsubscribe();
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.listRequest = this.schedulesService
      .getAllSchedules({ page: this.page(), limit: this.limit(), ...this.activeFilters() })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: ({ data }) => {
          this.schedules.set(data.items);
          this.page.set(data.page);
          this.total.set(data.total);
          this.totalPages.set(data.totalPages);
        },
        error: (error: unknown) => {
          this.schedules.set([]);
          this.total.set(0);
          this.totalPages.set(0);
          this.errorMessage.set(getHttpErrorMessage(error, 'Unable to load schedules.'));
        },
      });
  }

  onSearchChange(value: string): void {
    this.searchChanges.next(value);
  }

  onClassFilterChange(classId: string): void {
    this.classFilter.set(classId);
    this.reload();
  }

  onTeacherFilterChange(teacherId: number | null): void {
    this.teacherFilter.set(teacherId);
    this.reload();
  }

  onDayFilterChange(day: ScheduleDayCode | ''): void {
    this.dayFilter.set(day);
    this.reload();
  }

  onLimitChange(limit: number): void {
    this.limit.set(limit);
    this.reload();
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages() || page === this.page() || this.isLoading()) return;
    this.page.set(page);
    this.loadSchedules();
  }

  /** The grid is re-created after empty/error states, so restore the header sort indicator. */
  onGridReady({ api }: { api: GridApi<ScheduleListItem> }): void {
    const sort = this.sort();
    api.applyColumnState({
      state: sort ? [{ colId: sort.sortBy, sort: sort.sortOrder === 'ASC' ? 'asc' : 'desc' }] : [],
      defaultState: { sort: null },
    });
  }

  onSortChanged({ api }: SortChangedEvent<ScheduleListItem>): void {
    const sortedColumn = api.getColumnState().find((column) => column.sort);
    const next: SortState | null = sortedColumn
      ? { sortBy: sortedColumn.colId as ScheduleSortBy, sortOrder: sortedColumn.sort === 'asc' ? 'ASC' : 'DESC' }
      : null;

    const current = this.sort();
    if (next?.sortBy === current?.sortBy && next?.sortOrder === current?.sortOrder) return;

    this.sort.set(next);
    this.reload();
  }

  createSchedule(): void {
    void this.router.navigate(['/admin/schedule/create']);
  }

  exportSchedules(): void {
    if (this.isExporting()) return;
    this.isExporting.set(true);

    this.schedulesService
      .getAllMatchingSchedules(this.activeFilters())
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isExporting.set(false)),
      )
      .subscribe({
        next: (rows) => {
          downloadCsv('schedules.csv', CSV_COLUMNS, rows);
          this.toaster.success(`${rows.length} schedule row${rows.length === 1 ? '' : 's'} exported.`);
        },
        // HTTP failures are already surfaced by the global ErrorInterceptor toast.
        error: () => undefined,
      });
  }

  private viewSchedule(row: ScheduleListItem): void {
    void this.router.navigate(['/admin/schedule', row.scheduleId]);
  }

  private editSchedule(row: ScheduleListItem): void {
    void this.router.navigate(['/admin/schedule', row.scheduleId, 'edit']);
  }

  /** A page beyond the last one returns no rows, so every filter/sort change starts at page 1. */
  private reload(): void {
    this.page.set(1);
    this.loadSchedules();
  }

  private loadFilterOptions(): void {
    this.studentsService
      .getClassOptions()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (classes) =>
          this.classOptions.set(
            [...classes].sort((a, b) => naturalCompare(classLabel(a.name, a.section), classLabel(b.name, b.section))),
          ),
        error: () => this.classOptions.set([]),
      });

    this.teachersService
      .getAllMatchingTeachers()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (teachers) =>
          this.teacherOptions.set(
            teachers
              .map(({ id, teacher_name }) => ({ id, name: teacher_name }))
              .sort((a, b) => naturalCompare(a.name, b.name)),
          ),
        error: () => this.teacherOptions.set([]),
      });
  }

  private loadSummary(): void {
    this.schedulesService
      .getAllMatchingSchedules()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (items) => this.summary.set(summarizeSchedules(items)),
        error: () => this.summary.set(null),
      });
  }
}
