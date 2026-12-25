import {
  SCHEDULE_DAYS,
  SCHEDULE_DAY_LABELS,
  ScheduleDayCode,
  ScheduleListItem,
} from '@app/core/models/schedule.model';

export const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
export const SUBJECT_TONE_COUNT = 6;

export interface TimetableEntry {
  startTime: string;
  endTime: string;
  subject: string;
  teacherName: string;
}

export interface TimetableDay {
  day: ScheduleDayCode;
  periods: TimetableEntry[];
}

export interface TimetablePeriodRow {
  kind: 'period';
  key: string;
  startTime: string;
  endTime: string;
  cells: Partial<Record<ScheduleDayCode, TimetableEntry>>;
}

export interface TimetableBreakRow {
  kind: 'break';
  key: string;
  startTime: string;
  endTime: string;
}

export type TimetableRow = TimetablePeriodRow | TimetableBreakRow;

export interface ScheduleSummary {
  classes: number;
  periods: number;
  teachers: number;
}

export function isScheduleDay(value: string): value is ScheduleDayCode {
  return (SCHEDULE_DAYS as readonly string[]).includes(value);
}

export function isValidTime(value: string | null | undefined): value is string {
  return !!value && TIME_PATTERN.test(value);
}

export function toMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

export function fromMinutes(total: number): string {
  const hours = Math.floor(total / 60);
  return `${String(hours).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

/** "13:05" → "01:05 PM" */
export function formatTime(time: string): string {
  const [hours, minutes] = time.split(':').map(Number);
  const meridiem = hours < 12 ? 'AM' : 'PM';
  return `${String(hours % 12 || 12).padStart(2, '0')}:${String(minutes).padStart(2, '0')} ${meridiem}`;
}

/** "08:00","08:45" → "08:00 – 08:45 AM"; keeps both meridiems when they differ. */
export function formatTimeRange(startTime: string, endTime: string): string {
  const start = formatTime(startTime);
  const end = formatTime(endTime);
  return start.endsWith(end.slice(-2)) ? `${start.slice(0, -3)} – ${end}` : `${start} – ${end}`;
}

/** Contiguous runs of 3+ days read as a range ("Mon – Sat"), anything else as a list. */
export function formatDays(days: readonly ScheduleDayCode[]): string {
  const ordered = SCHEDULE_DAYS.filter((day) => days.includes(day));
  if (!ordered.length) return '—';

  const indexes = ordered.map((day) => SCHEDULE_DAYS.indexOf(day));
  const isContiguous = indexes.every((value, i) => i === 0 || value === indexes[i - 1] + 1);

  return isContiguous && ordered.length >= 3
    ? `${SCHEDULE_DAY_LABELS[ordered[0]]} – ${SCHEDULE_DAY_LABELS[ordered[ordered.length - 1]]}`
    : ordered.map((day) => SCHEDULE_DAY_LABELS[day]).join(', ');
}

export function classLabel(name: string, section?: string | null): string {
  return section ? `${name}-${section}` : name;
}

export function naturalCompare(left: string, right: string): number {
  return left.localeCompare(right, undefined, { numeric: true, sensitivity: 'base' });
}

/** Stable colour bucket per subject so the same subject looks the same everywhere. */
export function subjectTone(subject: string): number {
  let hash = 0;
  for (const char of subject.trim().toLowerCase()) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }
  return hash % SUBJECT_TONE_COUNT;
}

/**
 * Turns per-day periods into timetable rows: one row per distinct time slot,
 * with a break row wherever there is a gap between consecutive slots.
 */
export function buildTimetableRows(days: readonly TimetableDay[]): TimetableRow[] {
  const slots = new Map<string, TimetablePeriodRow>();

  for (const { day, periods } of days) {
    for (const period of periods) {
      const key = `${period.startTime}-${period.endTime}`;
      const slot = slots.get(key) ?? {
        kind: 'period',
        key,
        startTime: period.startTime,
        endTime: period.endTime,
        cells: {},
      };
      slot.cells[day] ??= period;
      slots.set(key, slot);
    }
  }

  const ordered = [...slots.values()].sort(
    (a, b) =>
      toMinutes(a.startTime) - toMinutes(b.startTime) || toMinutes(a.endTime) - toMinutes(b.endTime),
  );

  const rows: TimetableRow[] = [];
  let latestEnd: number | null = null;

  for (const slot of ordered) {
    if (latestEnd !== null && toMinutes(slot.startTime) > latestEnd) {
      const breakStart = fromMinutes(latestEnd);
      rows.push({ kind: 'break', key: `break-${breakStart}`, startTime: breakStart, endTime: slot.startTime });
    }
    rows.push(slot);
    latestEnd = Math.max(latestEnd ?? 0, toMinutes(slot.endTime));
  }

  return rows;
}

/**
 * Counts only the newest version of each class schedule — a newer effectiveFrom
 * ends the previous version, so older rows would double count.
 */
export function summarizeSchedules(items: readonly ScheduleListItem[]): ScheduleSummary {
  const latestByClass = new Map<string, string>();
  for (const item of items) {
    const latest = latestByClass.get(item.classId);
    if (!latest || item.effectiveFrom > latest) latestByClass.set(item.classId, item.effectiveFrom);
  }

  const current = items.filter((item) => latestByClass.get(item.classId) === item.effectiveFrom);

  return {
    classes: latestByClass.size,
    periods: current.length,
    teachers: new Set(current.map((item) => item.teacherId)).size,
  };
}
