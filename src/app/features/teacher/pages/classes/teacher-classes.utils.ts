import {
  SCHEDULE_DAYS,
  SCHEDULE_DAY_LABELS,
  ScheduleDayCode,
  ScheduleListItem,
} from '@app/core/models/schedule.model';
import { classLabel, naturalCompare, toMinutes } from '@app/features/admin/schedules/schedule.utils';

const CLASS_TONE_COUNT = 6;
const DAYS_IN_WEEK = 7;

export interface TeacherClass {
  classId: string;
  label: string;
  subjects: string;
  tone: number;
  /** Set only while the class's schedule has not started yet ("YYYY-MM-DD"). */
  startsOn: string | null;
  periods: ScheduleListItem[];
}

export interface WeeklyEntry {
  key: string;
  label: string;
  subject: string;
  tone: number;
}

export interface WeeklyRow {
  key: string;
  startTime: string;
  endTime: string;
  cells: Record<ScheduleDayCode, WeeklyEntry[]>;
}

/** Local calendar date as "YYYY-MM-DD" (toISOString would shift the day near midnight). */
export function toDateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${String(date.getDate()).padStart(2, '0')}`;
}

/**
 * The API lists every version of a class schedule. Keep one per class: the version
 * in effect today, or the earliest upcoming one when none has started yet.
 */
export function selectActivePeriods(items: readonly ScheduleListItem[], today: string): ScheduleListItem[] {
  const versionByClass = new Map<string, string>();

  for (const { classId, effectiveFrom } of items) {
    const chosen = versionByClass.get(classId);
    if (!chosen || isBetterVersion(effectiveFrom, chosen, today)) {
      versionByClass.set(classId, effectiveFrom);
    }
  }

  return items.filter((item) => versionByClass.get(item.classId) === item.effectiveFrom);
}

export function buildTeacherClasses(periods: readonly ScheduleListItem[], today: string): TeacherClass[] {
  const periodsByClass = new Map<string, ScheduleListItem[]>();
  for (const period of periods) {
    periodsByClass.set(period.classId, [...(periodsByClass.get(period.classId) ?? []), period]);
  }

  return [...periodsByClass.entries()]
    .map(([classId, classPeriods]) => {
      const { className, section, effectiveFrom } = classPeriods[0];
      return {
        classId,
        label: classLabel(className, section),
        subjects: [...new Set(classPeriods.map(({ subject }) => subject))].join(', '),
        startsOn: effectiveFrom > today ? effectiveFrom : null,
        periods: classPeriods,
      };
    })
    .sort((a, b) => naturalCompare(a.label, b.label))
    .map((item, index) => ({ ...item, tone: index % CLASS_TONE_COUNT }));
}

/** One row per distinct time slot, one column per school day. */
export function buildWeeklyRows(classes: readonly TeacherClass[]): WeeklyRow[] {
  const rows = new Map<string, WeeklyRow>();

  for (const { classId, label, tone, periods } of classes) {
    for (const { startTime, endTime, subject, days } of periods) {
      const key = `${startTime}-${endTime}`;
      const row = rows.get(key) ?? { key, startTime, endTime, cells: emptyCells() };
      for (const day of days) {
        row.cells[day].push({ key: `${classId}-${subject}`, label, subject, tone });
      }
      rows.set(key, row);
    }
  }

  return [...rows.values()].sort(
    (a, b) =>
      toMinutes(a.startTime) - toMinutes(b.startTime) || toMinutes(a.endTime) - toMinutes(b.endTime),
  );
}

/** "Now", "Next 11:20" (today) or "Next Mon 08:00" (a later day). */
export function nextPeriodLabel(periods: readonly ScheduleListItem[], now: Date): string {
  const minutesNow = now.getHours() * 60 + now.getMinutes();

  // Offset 7 covers a class taught once a week whose period today is already over.
  for (let offset = 0; offset <= DAYS_IN_WEEK; offset++) {
    // Date#getDay starts on Sunday; SCHEDULE_DAYS starts on Monday and has no Sunday.
    const day = SCHEDULE_DAYS[(now.getDay() + offset + DAYS_IN_WEEK - 1) % DAYS_IN_WEEK];
    if (!day) continue;

    const next = periods
      .filter(({ days, endTime }) => days.includes(day) && (offset > 0 || toMinutes(endTime) > minutesNow))
      .sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime))[0];
    if (!next) continue;

    if (offset > 0) return `Next ${SCHEDULE_DAY_LABELS[day]} ${next.startTime}`;
    return toMinutes(next.startTime) <= minutesNow ? 'Now' : `Next ${next.startTime}`;
  }

  return '';
}

function isBetterVersion(candidate: string, chosen: string, today: string): boolean {
  const candidateStarted = candidate <= today;
  const chosenStarted = chosen <= today;
  if (candidateStarted !== chosenStarted) return candidateStarted;
  return candidateStarted ? candidate > chosen : candidate < chosen;
}

function emptyCells(): Record<ScheduleDayCode, WeeklyEntry[]> {
  return { MON: [], TUE: [], WED: [], THU: [], FRI: [], SAT: [] };
}
