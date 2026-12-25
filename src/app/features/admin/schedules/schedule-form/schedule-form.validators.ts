import { AbstractControl, FormArray, ValidationErrors, ValidatorFn } from '@angular/forms';
import { isValidTime, toMinutes } from '../schedule.utils';

export const MAX_PERIODS_PER_DAY = 20;
export const SUBJECT_MIN_LENGTH = 2;
export const SUBJECT_MAX_LENGTH = 50;

interface TimedValue {
  startTime: string;
  endTime: string;
}

/** Subject is free text: required, and 2–50 characters after trimming. */
export const subjectValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const length = String(control.value ?? '').trim().length;
  if (!length) return { required: true };
  if (length < SUBJECT_MIN_LENGTH) return { minlength: { requiredLength: SUBJECT_MIN_LENGTH } };
  if (length > SUBJECT_MAX_LENGTH) return { maxlength: { requiredLength: SUBJECT_MAX_LENGTH } };
  return null;
};

/** Period group: endTime must be after startTime. */
export const periodTimeRangeValidator: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const { startTime, endTime } = group.value as Partial<TimedValue>;
  return isValidTime(startTime) && isValidTime(endTime) && toMinutes(endTime) <= toMinutes(startTime)
    ? { endBeforeStart: true }
    : null;
};

/** Periods of one day: 1–20 rows that must not overlap (back-to-back is allowed). */
export const periodsValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const periods = (control as FormArray).getRawValue() as TimedValue[];

  if (!periods.length) return { noPeriods: true };
  if (periods.length > MAX_PERIODS_PER_DAY) return { tooManyPeriods: { max: MAX_PERIODS_PER_DAY } };

  const timed = periods
    .map((period, index) => ({ ...period, index }))
    .filter((period) => isValidTime(period.startTime) && isValidTime(period.endTime))
    .sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));

  // Once the earlier rows are known not to overlap, only the previous row can clash.
  for (let i = 1; i < timed.length; i++) {
    const previous = timed[i - 1];
    const current = timed[i];
    if (toMinutes(current.startTime) < toMinutes(previous.endTime)) {
      const [first, second] = [previous.index, current.index].sort((a, b) => a - b);
      return { overlap: { first: first + 1, second: second + 1 } };
    }
  }

  return null;
};
