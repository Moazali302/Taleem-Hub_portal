export type TeacherStatTone = 'indigo' | 'teal' | 'amber' | 'green';
export type TeacherStatIcon = 'classes' | 'students' | 'results' | 'leaves';
export type BadgeTone = 'danger' | 'warning' | 'info' | 'success';

export interface TeacherAttendanceSummary {
  /** 24h "HH:mm"; null until the teacher checks in. */
  checkInTime: string | null;
  locationVerified: boolean;
  monthPercent: number;
  present: number;
  late: number;
  absent: number;
}

export interface TeacherPeriod {
  id: string;
  /** 24h "HH:mm" */
  startTime: string;
  endTime: string;
  className: string;
  subject: string;
  room: string;
  students: number;
}

export interface TeacherDashboardStat {
  id: string;
  label: string;
  value: number;
  caption: string;
  icon: TeacherStatIcon;
  tone: TeacherStatTone;
  captionTone?: 'danger' | 'success';
  highlighted?: boolean;
}

export interface TeacherPendingTask {
  id: string;
  title: string;
  meta: string;
  badge: string;
  badgeTone: BadgeTone;
}

export interface TeacherClassAttendance {
  className: string;
  students: number;
  percent: number;
}

export interface TeacherDashboardAnnouncement {
  id: string;
  title: string;
  meta: string;
  badge: string;
  badgeTone: BadgeTone;
}

export interface TeacherDashboardData {
  attendance: TeacherAttendanceSummary;
  timetable: TeacherPeriod[];
  stats: TeacherDashboardStat[];
  pendingTasks: TeacherPendingTask[];
  classAttendance: TeacherClassAttendance[];
  announcements: TeacherDashboardAnnouncement[];
}
