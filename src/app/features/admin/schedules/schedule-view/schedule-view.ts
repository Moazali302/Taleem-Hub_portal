import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { AdminSchedulesService } from '@app/core/services/admin-schedules.service';
import { ScheduleDetail } from '@app/core/models/schedule.model';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';
import { ScheduleTimetableComponent } from '../schedule-timetable/schedule-timetable';
import { classLabel, formatDays } from '../schedule.utils';

@Component({
  selector: 'app-schedule-view',
  standalone: true,
  imports: [DatePipe, RouterLink, ScheduleTimetableComponent],
  templateUrl: './schedule-view.html',
  styleUrl: './schedule-view.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ScheduleViewComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly schedulesService = inject(AdminSchedulesService);
  private readonly destroyRef = inject(DestroyRef);

  readonly scheduleId = this.route.snapshot.paramMap.get('id') ?? '';
  readonly schedule = signal<ScheduleDetail | null>(null);
  readonly isLoading = signal(true);
  readonly errorMessage = signal('');

  readonly classTitle = computed(() => {
    const schedule = this.schedule();
    return schedule ? classLabel(schedule.className, schedule.section) : '';
  });
  readonly dayRange = computed(() => formatDays(this.schedule()?.days.map(({ day }) => day) ?? []));
  readonly periodCount = computed(
    () => this.schedule()?.days.reduce((count, { periods }) => count + periods.length, 0) ?? 0,
  );

  constructor() {
    this.loadSchedule();
  }

  loadSchedule(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.schedulesService
      .getScheduleById(this.scheduleId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: ({ data }) => this.schedule.set(data),
        error: (error: unknown) => this.errorMessage.set(getHttpErrorMessage(error, 'Unable to load this schedule.')),
      });
  }
}
