import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { finalize, map, timer } from 'rxjs';
import { AuthService } from '@app/core/auth/auth.service';
import { AdminSchedulesService } from '@app/core/services/admin-schedules.service';
import { SCHEDULE_DAYS, SCHEDULE_DAY_LABELS, ScheduleListItem } from '@app/core/models/schedule.model';
import { toDateKey } from '@app/shared/utlis/date.util';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';
import {
  buildTeacherClasses,
  buildWeeklyRows,
  nextPeriodLabel,
  selectActivePeriods,
} from './teacher-classes.utils';

const CLOCK_TICK_MS = 60_000;
const LOAD_ERROR = 'Unable to load your classes.';

@Component({
  selector: 'app-teacher-classes',
  standalone: true,
  imports: [DatePipe, RouterLink],
  templateUrl: './teacher-classes.component.html',
  styleUrl: './teacher-classes.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeacherClassesComponent {
  private readonly authService = inject(AuthService);
  private readonly schedulesService = inject(AdminSchedulesService);
  private readonly destroyRef = inject(DestroyRef);

  readonly days = SCHEDULE_DAYS;
  readonly dayLabels = SCHEDULE_DAY_LABELS;

  readonly isLoading = signal(true);
  readonly errorMessage = signal('');
  private readonly schedules = signal<ScheduleListItem[]>([]);

  /** Ticks every minute so the "Next" badges stay current. */
  private readonly now = toSignal(timer(0, CLOCK_TICK_MS).pipe(map(() => new Date())), {
    initialValue: new Date(),
  });
  private readonly today = computed(() => toDateKey(this.now()));

  private readonly teacherClasses = computed(() =>
    buildTeacherClasses(selectActivePeriods(this.schedules(), this.today()), this.today()),
  );

  readonly classes = computed(() =>
    this.teacherClasses().map((item) => ({ ...item, nextLabel: nextPeriodLabel(item.periods, this.now()) })),
  );
  readonly weeklyRows = computed(() => buildWeeklyRows(this.teacherClasses()));

  constructor() {
    this.loadClasses();
  }

  loadClasses(): void {
    // Never query without a teacherId: the endpoint would then return the whole school.
    const teacherId = this.authService.getUserId();
    if (teacherId === null) {
      this.isLoading.set(false);
      this.errorMessage.set(LOAD_ERROR);
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');

    this.schedulesService
      .getAllMatchingSchedules({ teacherId })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: (schedules) => this.schedules.set(schedules),
        error: (error: unknown) => this.errorMessage.set(getHttpErrorMessage(error, LOAD_ERROR)),
      });
  }
}
