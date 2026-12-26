import { AttendanceRegister } from '@app/core/models/student-attendance.model';
import { classLabel, naturalCompare, toMinutes } from '@app/features/admin/schedules/schedule.utils';

export interface ClassOption {
  id: string;
  label: string;
}

export interface PeriodOption {
  classId: string;
  startTime: string;
  label: string;
}

export function buildClassOptions(registers: readonly AttendanceRegister[]): ClassOption[] {
  const labels = new Map(
    registers.map(({ classId, className, section }) => [classId, classLabel(className, section)]),
  );
  return [...labels]
    .map(([id, label]) => ({ id, label }))
    .sort((a, b) => naturalCompare(a.label, b.label));
}

/** Numbers periods by their place in the teacher's day ("Period 2 · 08:40 – 09:20"). */
export function buildPeriodOptions(registers: readonly AttendanceRegister[]): PeriodOption[] {
  return [...registers]
    .sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime))
    .map(({ classId, startTime, endTime }, index) => ({
      classId,
      startTime,
      label: `Period ${index + 1} · ${startTime} – ${endTime}`,
    }));
}

/** The running period, else the first one still to be submitted, else the first. */
export function pickDefaultRegister(
  registers: readonly AttendanceRegister[],
  minutesNow: number | null,
): AttendanceRegister | undefined {
  const running = registers.find(
    ({ startTime, endTime }) =>
      minutesNow !== null && toMinutes(startTime) <= minutesNow && minutesNow < toMinutes(endTime),
  );
  return running ?? registers.find(({ registerId }) => !registerId) ?? registers[0];
}

export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase();
}

/** "1" → "01"; roll numbers that are not plain digits stay as they are. */
export function formatRollNo(rollNo: string): string {
  return /^\d$/.test(rollNo) ? `0${rollNo}` : rollNo;
}
