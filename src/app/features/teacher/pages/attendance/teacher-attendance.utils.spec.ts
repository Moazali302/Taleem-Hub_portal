import { describe, expect, it } from 'vitest';
import { AttendanceRegister } from '@app/core/models/student-attendance.model';
import {
  buildClassOptions,
  buildPeriodOptions,
  formatRollNo,
  initials,
  pickDefaultRegister,
} from './teacher-attendance.utils';

const register = (overrides: Partial<AttendanceRegister> = {}): AttendanceRegister => ({
  registerId: null,
  classId: 'c9',
  className: '9',
  section: 'B',
  subject: 'Mathematics',
  teacherId: 7,
  teacherName: 'Ayesha Khan',
  startTime: '08:40',
  endTime: '09:20',
  submittedAt: null,
  updatedAt: null,
  present: null,
  absent: null,
  leave: null,
  ...overrides,
});
const early = register({ classId: 'c10', className: '10', startTime: '08:00', endTime: '08:40', registerId: 'r1' });
const late = register({ startTime: '11:20', endTime: '12:00' });

describe('teacher attendance utils', () => {
  it('lists each class once in natural order', () => {
    expect(buildClassOptions([early, register(), late]).map(({ label }) => label)).toEqual(['9-B', '10-B']);
  });

  it('numbers periods by the time of day', () => {
    expect(buildPeriodOptions([late, register(), early]).map(({ label }) => label)).toEqual([
      'Period 1 · 08:00 – 08:40',
      'Period 2 · 08:40 – 09:20',
      'Period 3 · 11:20 – 12:00',
    ]);
  });

  it('prefers the running period, then the first pending one, then the first', () => {
    expect(pickDefaultRegister([early, register(), late], 11 * 60 + 30)).toBe(late);
    expect(pickDefaultRegister([early, late], null)).toBe(late);
    expect(pickDefaultRegister([early], null)).toBe(early);
    expect(pickDefaultRegister([], null)).toBeUndefined();
  });

  it('formats initials and roll numbers', () => {
    expect(initials(' Ali  Raza Khan')).toBe('AR');
    expect(['1', '12', 'A-1'].map(formatRollNo)).toEqual(['01', '12', 'A-1']);
  });
});
