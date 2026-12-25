import { describe, expect, it } from 'vitest';
import { ScheduleListItem } from '@app/core/models/schedule.model';
import {
  buildTeacherClasses,
  buildWeeklyRows,
  nextPeriodLabel,
  selectActivePeriods,
} from './teacher-classes.utils';

const period = (overrides: Partial<ScheduleListItem> = {}): ScheduleListItem => ({
  scheduleId: 's1',
  effectiveFrom: '2026-12-01',
  classId: 'c1',
  className: '8',
  section: 'A',
  subject: 'Mathematics',
  teacherId: 7,
  teacherName: 'Ayesha Khan',
  days: ['MON', 'WED'],
  startTime: '08:00',
  endTime: '08:40',
  ...overrides,
});

describe('selectActivePeriods', () => {
  const today = '2026-12-26';

  it('keeps the latest started version and ignores older and upcoming ones', () => {
    const items = ['2026-10-01', '2027-01-04', '2026-12-01'].map((effectiveFrom) => period({ effectiveFrom }));
    expect(selectActivePeriods(items, today).map((item) => item.effectiveFrom)).toEqual(['2026-12-01']);
  });

  it('falls back to the earliest upcoming version', () => {
    const items = ['2027-02-01', '2027-01-04'].map((effectiveFrom) => period({ effectiveFrom }));
    const active = selectActivePeriods(items, today);
    expect(active.map((item) => item.effectiveFrom)).toEqual(['2027-01-04']);
    expect(buildTeacherClasses(active, today)[0].startsOn).toBe('2027-01-04');
  });
});

describe('buildWeeklyRows', () => {
  it('orders slots by time and keeps every entry of a shared slot', () => {
    const classes = buildTeacherClasses(
      [
        period({ startTime: '10:00', endTime: '10:40' }),
        period(),
        period({ classId: 'c2', className: '9', section: 'B', days: ['MON'] }),
      ],
      '2026-12-26',
    );
    const rows = buildWeeklyRows(classes);

    expect(rows.map((row) => row.startTime)).toEqual(['08:00', '10:00']);
    expect(rows[0].cells.MON.map((entry) => entry.label)).toEqual(['8-A', '9-B']);
    expect(rows[0].cells.TUE).toEqual([]);
  });
});

describe('nextPeriodLabel', () => {
  // 2026-12-28 is a Monday.
  const at = (day: number, hours: number, minutes = 0) => new Date(2026, 11, day, hours, minutes);

  it('covers today, running, later-day and Sunday cases', () => {
    expect(nextPeriodLabel([period()], at(28, 7))).toBe('Next 08:00');
    expect(nextPeriodLabel([period()], at(28, 8, 10))).toBe('Now');
    expect(nextPeriodLabel([period()], at(28, 8, 40))).toBe('Next Wed 08:00');
    expect(nextPeriodLabel([period()], at(27, 9))).toBe('Next Mon 08:00');
  });

  it('wraps to next week for a once-a-week class', () => {
    expect(nextPeriodLabel([period({ days: ['MON'] })], at(28, 9))).toBe('Next Mon 08:00');
  });
});
