import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { SCHEDULE_DAY_LABELS } from '@app/core/models/schedule.model';
import { TimetableDay, buildTimetableRows, subjectTone } from '../schedule.utils';

/** Read-only weekly grid (time rows × day columns), used by the form preview and the view screen. */
@Component({
  selector: 'app-schedule-timetable',
  standalone: true,
  templateUrl: './schedule-timetable.html',
  styleUrl: './schedule-timetable.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ScheduleTimetableComponent {
  readonly days = input.required<TimetableDay[]>();
  readonly emptyMessage = input('No periods to show yet.');

  readonly dayLabels = SCHEDULE_DAY_LABELS;
  readonly columns = computed(() => this.days().map(({ day }) => day));
  readonly rows = computed(() => buildTimetableRows(this.days()));
  readonly tone = subjectTone;
}
