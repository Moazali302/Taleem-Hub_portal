import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatMenuModule } from '@angular/material/menu';
import { map, timer } from 'rxjs';
import { TeacherPeriod } from '@app/core/models/teacher-dashboard.model';
import { TEACHER_DASHBOARD_MOCK } from './teacher-dashboard.mock';

type PeriodStatus = 'done' | 'now' | 'upcoming';

interface PeriodView extends TeacherPeriod {
  status: PeriodStatus;
  statusLabel: string;
}

/** Below this class attendance % the bar turns red (needs follow-up). */
const LOW_ATTENDANCE_PERCENT = 85;
const CLOCK_TICK_MS = 60_000;

@Component({
  selector: 'app-teacher-dashboard',
  standalone: true,
  imports: [DatePipe, RouterLink, MatMenuModule],
  templateUrl: './teacher-dashboard.component.html',
  styleUrl: './teacher-dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeacherDashboardComponent {
  // TODO: replace TEACHER_DASHBOARD_MOCK with TeacherDashboardService data once the API is ready.
  private readonly data = TEACHER_DASHBOARD_MOCK;

  readonly lowAttendancePercent = LOW_ATTENDANCE_PERCENT;
  readonly attendance = this.data.attendance;
  readonly checkInLabel = this.attendance.checkInTime ? formatTime12h(this.attendance.checkInTime) : null;
  readonly stats = this.data.stats;
  readonly pendingTasks = this.data.pendingTasks;
  readonly classAttendance = this.data.classAttendance;
  readonly announcements = this.data.announcements;

  /** Re-evaluates period status every minute so "Now · x min left" stays current. */
  readonly now = toSignal(timer(0, CLOCK_TICK_MS).pipe(map(() => new Date())), {
    initialValue: new Date(),
  });

  readonly periods = computed<PeriodView[]>(() => {
    const current = this.now();
    const minutesNow = current.getHours() * 60 + current.getMinutes();

    return this.data.timetable.map((period) => {
      const start = toMinutes(period.startTime);
      const end = toMinutes(period.endTime);

      if (minutesNow >= end) return { ...period, status: 'done', statusLabel: 'Done' };
      if (minutesNow >= start) {
        return { ...period, status: 'now', statusLabel: `Now · ${end - minutesNow} min left` };
      }
      return { ...period, status: 'upcoming', statusLabel: 'Upcoming' };
    });
  });

  readonly timetableSummary = computed(() => {
    const periods = this.data.timetable;
    const classes = new Set(periods.map(({ className }) => className)).size;
    return `${periods.length} period${periods.length === 1 ? '' : 's'} · ${classes} class${classes === 1 ? '' : 'es'}`;
  });

  readonly completedTasks = signal<ReadonlySet<string>>(new Set());

  toggleTask(id: string): void {
    this.completedTasks.update((completed) => {
      const next = new Set(completed);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
}

function toMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

/** "07:52" → "7:52 AM" */
function formatTime12h(time: string): string {
  const [hours, minutes] = time.split(':').map(Number);
  return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${hours < 12 ? 'AM' : 'PM'}`;
}
