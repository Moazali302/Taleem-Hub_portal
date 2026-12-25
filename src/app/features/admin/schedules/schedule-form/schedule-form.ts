import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import {
  AbstractControl,
  FormArray,
  FormControl,
  FormGroup,
  FormRecord,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { finalize, map } from 'rxjs';
import { AdminSchedulesService } from '@app/core/services/admin-schedules.service';
import { AdminStudentsService } from '@app/core/services/admin-students.service';
import { AdminTeachersService } from '@app/core/services/admin-teachers.service';
import { ToastService } from '@app/core/services/toast.service';
import { StudentClassOption } from '@app/core/models/student.model';
import {
  SCHEDULE_DAYS,
  SCHEDULE_DAY_LABELS,
  ScheduleDay,
  ScheduleDayCode,
  ScheduleDetail,
  ScheduleMode,
  SchedulePeriodPayload,
  ScheduleWeekPayload,
} from '@app/core/models/schedule.model';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';
import { ScheduleTimetableComponent } from '../schedule-timetable/schedule-timetable';
import {
  TIME_PATTERN,
  TimetableDay,
  classLabel,
  isScheduleDay,
  isValidTime,
  naturalCompare,
  toMinutes,
} from '../schedule.utils';
import {
  MAX_PERIODS_PER_DAY,
  SUBJECT_MAX_LENGTH,
  periodTimeRangeValidator,
  periodsValidator,
  subjectValidator,
} from './schedule-form.validators';

type PeriodForm = FormGroup<{
  startTime: FormControl<string>;
  endTime: FormControl<string>;
  subject: FormControl<string>;
  teacherId: FormControl<number | null>;
}>;

type PeriodValue = ReturnType<PeriodForm['getRawValue']>;

interface TeacherOption {
  id: number;
  name: string;
}

interface FormAlert {
  title: string;
  message: string;
}

@Component({
  selector: 'app-schedule-form',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, ScheduleTimetableComponent],
  templateUrl: './schedule-form.html',
  styleUrl: './schedule-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ScheduleFormComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly schedulesService = inject(AdminSchedulesService);
  private readonly studentsService = inject(AdminStudentsService);
  private readonly teachersService = inject(AdminTeachersService);
  private readonly toaster = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly days = SCHEDULE_DAYS;
  readonly dayLabels = SCHEDULE_DAY_LABELS;
  readonly maxPeriods = MAX_PERIODS_PER_DAY;
  readonly subjectMaxLength = SUBJECT_MAX_LENGTH;
  readonly scheduleId = this.route.snapshot.paramMap.get('id');
  readonly isEdit = this.scheduleId !== null;

  readonly form = this.fb.group({
    className: ['', Validators.required],
    section: [''],
    effectiveFrom: ['', Validators.required],
    mode: this.fb.control<ScheduleMode>('ALL_DAYS'),
    days: this.fb.control<ScheduleDayCode[]>([...SCHEDULE_DAYS], Validators.required),
    sharedPeriods: this.fb.array<PeriodForm>([], periodsValidator),
    dayPeriods: new FormRecord<FormArray<PeriodForm>>(
      Object.fromEntries(
        SCHEDULE_DAYS.map((day) => [day, this.fb.array<PeriodForm>([], periodsValidator)]),
      ),
    ),
  });

  readonly classes = signal<StudentClassOption[]>([]);
  readonly teacherOptions = signal<TeacherOption[]>([]);
  readonly schedule = signal<ScheduleDetail | null>(null);
  readonly isLoading = signal(this.isEdit);
  readonly loadError = signal('');
  readonly optionsError = signal('');
  readonly isSaving = signal(false);
  readonly formAlert = signal<FormAlert | null>(null);
  readonly activeDay = signal<ScheduleDayCode>(SCHEDULE_DAYS[0]);

  /** getRawValue so read-only (disabled) controls still feed the preview. */
  private readonly formValue = toSignal(
    this.form.valueChanges.pipe(map(() => this.form.getRawValue())),
    { initialValue: this.form.getRawValue() },
  );

  readonly mode = computed(() => this.formValue().mode);
  readonly selectedDays = computed(() => SCHEDULE_DAYS.filter((day) => this.formValue().days.includes(day)));
  readonly allDaysSelected = computed(() => this.selectedDays().length === SCHEDULE_DAYS.length);
  readonly classNames = computed(() =>
    [...new Set(this.classes().map(({ name }) => name))].sort(naturalCompare),
  );
  readonly sectionOptions = computed(() => this.sectionsFor(this.formValue().className));

  readonly selectedClass = computed(() => {
    const schedule = this.schedule();
    if (schedule) return this.classes().find(({ id }) => id === schedule.classId) ?? null;

    const { className, section } = this.formValue();
    return this.classes().find((option) => option.name === className && (option.section ?? '') === section) ?? null;
  });

  readonly classTitle = computed(() => {
    const schedule = this.schedule();
    if (schedule) return classLabel(schedule.className, schedule.section);
    const selected = this.selectedClass();
    return selected ? classLabel(selected.name, selected.section) : '';
  });

  readonly subjectSuggestions = computed(() => this.selectedClass()?.subjects ?? []);

  readonly previewDays = computed<TimetableDay[]>(() => {
    const value = this.formValue();
    const teacherNames = new Map(this.teacherOptions().map(({ id, name }) => [id, name]));

    const toEntries = (periods: PeriodValue[]) =>
      periods
        .filter(({ startTime, endTime }) =>
          isValidTime(startTime) && isValidTime(endTime) && toMinutes(endTime) > toMinutes(startTime),
        )
        .map((period) => ({
          startTime: period.startTime,
          endTime: period.endTime,
          subject: period.subject.trim() || '—',
          teacherName: period.teacherId === null ? '' : (teacherNames.get(period.teacherId) ?? ''),
        }));

    return this.selectedDays().map((day) => ({
      day,
      periods: toEntries(value.mode === 'ALL_DAYS' ? value.sharedPeriods : (value.dayPeriods[day] ?? [])),
    }));
  });

  constructor() {
    this.form.controls.className.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((name) => this.onClassNameChange(name));

    this.loadClasses();
    this.loadTeachers();

    if (this.scheduleId) {
      this.loadSchedule(this.scheduleId);
    } else {
      this.fillPeriods(this.form.controls.sharedPeriods, []);
      this.syncEnabledPeriodArrays();
    }
  }

  get activePeriods(): FormArray<PeriodForm> {
    return this.mode() === 'ALL_DAYS'
      ? this.form.controls.sharedPeriods
      : this.form.controls.dayPeriods.controls[this.activeDay()];
  }

  get copySourceDays(): ScheduleDayCode[] {
    return this.selectedDays().filter((day) => day !== this.activeDay());
  }

  showError(control: AbstractControl): boolean {
    return control.invalid && (control.touched || control.dirty);
  }

  dayHasError(day: ScheduleDayCode): boolean {
    return this.showError(this.form.controls.dayPeriods.controls[day]);
  }

  isDaySelected(day: ScheduleDayCode): boolean {
    return this.selectedDays().includes(day);
  }

  toggleDay(day: ScheduleDayCode): void {
    const selected = this.form.controls.days.value;
    this.setDays(selected.includes(day) ? selected.filter((d) => d !== day) : [...selected, day]);
  }

  toggleAllDays(checked: boolean): void {
    this.setDays(checked ? [...SCHEDULE_DAYS] : []);
  }

  setMode(mode: ScheduleMode): void {
    if (mode === this.form.controls.mode.value) return;
    const { sharedPeriods, dayPeriods, days } = this.form.controls;

    if (mode === 'PER_DAY') {
      const source = sharedPeriods.getRawValue();
      for (const day of days.value) {
        if (!dayPeriods.controls[day].length) this.fillPeriods(dayPeriods.controls[day], source);
      }
      this.activeDay.set(this.selectedDays()[0] ?? SCHEDULE_DAYS[0]);
    } else {
      this.fillPeriods(sharedPeriods, this.activePeriods.getRawValue());
    }

    this.form.controls.mode.setValue(mode);
    this.syncEnabledPeriodArrays();
  }

  selectDay(day: ScheduleDayCode): void {
    this.activeDay.set(day);
  }

  copyFromDay(source: string): void {
    if (!isScheduleDay(source)) return;
    const { dayPeriods } = this.form.controls;
    this.fillPeriods(dayPeriods.controls[this.activeDay()], dayPeriods.controls[source].getRawValue());
    dayPeriods.controls[this.activeDay()].markAsDirty();
  }

  addPeriod(): void {
    const periods = this.activePeriods;
    if (periods.length >= MAX_PERIODS_PER_DAY) return;

    const lastEnd = periods.length ? periods.at(periods.length - 1).controls.endTime.value : '';
    periods.push(this.createPeriod({ startTime: isValidTime(lastEnd) ? lastEnd : '' }));
  }

  removePeriod(index: number): void {
    const periods = this.activePeriods;
    periods.removeAt(index);
    periods.markAsDirty();
  }

  cancel(): void {
    void this.router.navigate(['/admin/schedule']);
  }

  save(): void {
    if (this.isSaving()) return;
    this.formAlert.set(null);

    const classId = this.schedule()?.classId ?? this.selectedClass()?.id;
    if (this.form.invalid || !classId) {
      this.form.markAllAsTouched();
      return;
    }

    const week = this.buildWeekPayload();
    const request$ = this.scheduleId
      ? this.schedulesService.updateSchedule(this.scheduleId, week)
      : this.schedulesService.createSchedule({
          classId,
          effectiveFrom: this.form.controls.effectiveFrom.value,
          ...week,
        });

    this.isSaving.set(true);
    request$
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: ({ data }) => {
          this.toaster.success(this.isEdit ? 'Schedule updated successfully.' : 'Schedule created successfully.');
          void this.router.navigate(['/admin/schedule', data.id]);
        },
        // Keep the user's input; show the backend reason (e.g. teacher already booked) inline.
        error: (error: unknown) =>
          this.formAlert.set({
            title: error instanceof HttpErrorResponse && error.status === 409 ? 'Conflict' : 'Unable to save',
            message: getHttpErrorMessage(error),
          }),
      });
  }

  private setDays(next: ScheduleDayCode[]): void {
    const ordered = SCHEDULE_DAYS.filter((day) => next.includes(day));
    const { dayPeriods, days, mode } = this.form.controls;

    // In ALL_DAYS mode day arrays stay empty so switching to PER_DAY copies the shared periods.
    if (mode.value === 'PER_DAY') {
      for (const day of ordered) {
        if (!dayPeriods.controls[day].length) this.fillPeriods(dayPeriods.controls[day], []);
      }
    }

    days.setValue(ordered);
    days.markAsTouched();

    if (ordered.length && !ordered.includes(this.activeDay())) this.activeDay.set(ordered[0]);
    this.syncEnabledPeriodArrays();
  }

  /** Only the period arrays the current mode will submit take part in validation. */
  private syncEnabledPeriodArrays(): void {
    const { sharedPeriods, dayPeriods, mode, days } = this.form.controls;
    const isPerDay = mode.value === 'PER_DAY';

    setEnabled(sharedPeriods, !isPerDay);
    for (const day of SCHEDULE_DAYS) {
      setEnabled(dayPeriods.controls[day], isPerDay && days.value.includes(day));
    }
  }

  /** Replaces the rows of `target`; always leaves at least one row to fill in. */
  private fillPeriods(target: FormArray<PeriodForm>, values: Partial<PeriodValue>[]): void {
    target.clear({ emitEvent: false });
    (values.length ? values : [{}]).forEach((value) =>
      target.push(this.createPeriod(value), { emitEvent: false }),
    );
    target.updateValueAndValidity();
  }

  private createPeriod(value: Partial<PeriodValue> = {}): PeriodForm {
    return this.fb.group(
      {
        startTime: [value.startTime ?? '', [Validators.required, Validators.pattern(TIME_PATTERN)]],
        endTime: [value.endTime ?? '', [Validators.required, Validators.pattern(TIME_PATTERN)]],
        subject: [value.subject ?? '', subjectValidator],
        teacherId: this.fb.control<number | null>(value.teacherId ?? null, Validators.required),
      },
      { validators: periodTimeRangeValidator },
    );
  }

  private buildWeekPayload(): ScheduleWeekPayload {
    const { mode, sharedPeriods, dayPeriods } = this.form.controls;
    const days = this.selectedDays();
    const toPayload = (periods: FormArray<PeriodForm>): SchedulePeriodPayload[] =>
      periods.getRawValue().map(({ startTime, endTime, subject, teacherId }) => ({
        startTime,
        endTime,
        subject: subject.trim(),
        teacherId: teacherId as number,
      }));

    return mode.value === 'ALL_DAYS'
      ? { mode: 'ALL_DAYS', days, periods: toPayload(sharedPeriods) }
      : { mode: 'PER_DAY', days: days.map((day) => ({ day, periods: toPayload(dayPeriods.controls[day]) })) };
  }

  private sectionsFor(className: string): string[] {
    return this.classes()
      .filter((option) => option.name === className && option.section)
      .map((option) => option.section as string)
      .sort(naturalCompare);
  }

  private onClassNameChange(className: string): void {
    const sections = this.sectionsFor(className);
    const { section } = this.form.controls;
    section.setValidators(sections.length ? Validators.required : null);
    section.setValue(sections.length === 1 ? sections[0] : '');
  }

  private loadClasses(): void {
    this.studentsService
      .getClassOptions()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (classes) => this.classes.set(classes),
        error: () => this.optionsError.set('Classes could not be loaded. Refresh the page to try again.'),
      });
  }

  private loadTeachers(): void {
    this.teachersService
      .getAllMatchingTeachers({ status: 'active' })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (teachers) => this.mergeTeacherOptions(teachers.map(({ id, teacher_name }) => ({ id, name: teacher_name }))),
        error: () => this.optionsError.set('Teachers could not be loaded. Refresh the page to try again.'),
      });
  }

  /** Keeps teachers already used by the schedule selectable even if they are no longer active. */
  private mergeTeacherOptions(options: TeacherOption[]): void {
    this.teacherOptions.update((current) => {
      const byId = new Map(current.map((option) => [option.id, option]));
      options.forEach((option) => byId.set(option.id, option));
      return [...byId.values()].sort((a, b) => naturalCompare(a.name, b.name));
    });
  }

  private loadSchedule(id: string): void {
    this.schedulesService
      .getScheduleById(id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: ({ data }) => this.prefill(data),
        error: (error: unknown) => this.loadError.set(getHttpErrorMessage(error, 'Unable to load this schedule.')),
      });
  }

  /** Opens in ALL_DAYS mode only when every day has identical periods, otherwise PER_DAY. */
  private prefill(schedule: ScheduleDetail): void {
    const { className, section, effectiveFrom, sharedPeriods, dayPeriods } = this.form.controls;
    const toValues = ({ periods }: ScheduleDay): PeriodValue[] =>
      periods.map(({ startTime, endTime, subject, teacherId }) => ({
        startTime: startTime.slice(0, 5),
        endTime: endTime.slice(0, 5),
        subject,
        teacherId,
      }));

    const [first, ...rest] = schedule.days;
    const firstSignature = first ? JSON.stringify(toValues(first)) : '';
    const sameForAllDays = !!first && rest.every((day) => JSON.stringify(toValues(day)) === firstSignature);
    const days = schedule.days.map(({ day }) => day);

    this.schedule.set(schedule);
    this.form.patchValue(
      {
        className: schedule.className,
        section: schedule.section ?? '',
        effectiveFrom: schedule.effectiveFrom.slice(0, 10),
        mode: sameForAllDays ? 'ALL_DAYS' : 'PER_DAY',
        days,
      },
      { emitEvent: false },
    );

    if (sameForAllDays) {
      this.fillPeriods(sharedPeriods, toValues(first));
    } else {
      schedule.days.forEach((day) => this.fillPeriods(dayPeriods.controls[day.day], toValues(day)));
    }

    [className, section, effectiveFrom].forEach((control) => control.disable({ emitEvent: false }));
    this.activeDay.set(days[0] ?? SCHEDULE_DAYS[0]);
    this.mergeTeacherOptions(
      schedule.days.flatMap(({ periods }) => periods.map(({ teacherId, teacherName }) => ({ id: teacherId, name: teacherName }))),
    );
    this.syncEnabledPeriodArrays();
    this.form.updateValueAndValidity();
  }
}

function setEnabled(control: AbstractControl, enabled: boolean): void {
  if (enabled) control.enable({ emitEvent: false });
  else control.disable({ emitEvent: false });
}
