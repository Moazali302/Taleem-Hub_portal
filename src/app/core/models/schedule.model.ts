export const SCHEDULE_DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] as const;

export type ScheduleDayCode = (typeof SCHEDULE_DAYS)[number];
export type ScheduleMode = 'ALL_DAYS' | 'PER_DAY';
export type ScheduleSortBy = 'class' | 'subject' | 'teacher' | 'startTime' | 'effectiveFrom';
export type ScheduleSortOrder = 'ASC' | 'DESC';

export const SCHEDULE_DAY_LABELS: Record<ScheduleDayCode, string> = {
  MON: 'Mon',
  TUE: 'Tue',
  WED: 'Wed',
  THU: 'Thu',
  FRI: 'Fri',
  SAT: 'Sat',
};

export interface SchedulePeriodPayload {
  startTime: string;
  endTime: string;
  subject: string;
  teacherId: number;
}

export interface SchedulePeriod extends SchedulePeriodPayload {
  teacherName: string;
}

export interface ScheduleDay {
  day: ScheduleDayCode;
  periods: SchedulePeriod[];
}

export interface ScheduleDetail {
  id: string;
  classId: string;
  className: string;
  section: string;
  effectiveFrom: string;
  createdAt: string;
  updatedAt: string;
  days: ScheduleDay[];
}

export type ScheduleWeekPayload =
  | { mode: 'ALL_DAYS'; days: ScheduleDayCode[]; periods: SchedulePeriodPayload[] }
  | { mode: 'PER_DAY'; days: { day: ScheduleDayCode; periods: SchedulePeriodPayload[] }[] };

export type CreateSchedulePayload = { classId: string; effectiveFrom: string } & ScheduleWeekPayload;

export type UpdateSchedulePayload = ScheduleWeekPayload;

/** One grid row = schedule + subject + teacher + time; several rows can share a scheduleId. */
export interface ScheduleListItem {
  scheduleId: string;
  effectiveFrom: string;
  classId: string;
  className: string;
  section: string;
  subject: string;
  teacherId: number;
  teacherName: string;
  days: ScheduleDayCode[];
  startTime: string;
  endTime: string;
}

export interface ScheduleListFilters {
  search?: string;
  classId?: string;
  teacherId?: number;
  day?: ScheduleDayCode;
  sortBy?: ScheduleSortBy;
  sortOrder?: ScheduleSortOrder;
}

export interface ScheduleListQuery extends ScheduleListFilters {
  page: number;
  limit: number;
}

export interface SchedulePage {
  items: ScheduleListItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
