export type AttendanceStatus = 'present' | 'absent' | 'leave';

export const ATTENDANCE_STATUSES: { value: AttendanceStatus; label: string }[] = [
  { value: 'present', label: 'Present' },
  { value: 'absent', label: 'Absent' },
  { value: 'leave', label: 'Leave' },
];

export const ATTENDANCE_REMARK_MAX_LENGTH = 200;

/** One class period of a day. Register fields stay null until the teacher submits it. */
export interface AttendanceRegister {
  registerId: string | null;
  classId: string;
  className: string;
  section: string;
  subject: string;
  teacherId: number;
  teacherName: string;
  startTime: string;
  endTime: string;
  submittedAt: string | null;
  updatedAt: string | null;
  present: number | null;
  absent: number | null;
  leave: number | null;
}

export interface AttendanceStudent {
  studentId: string;
  rollNo: string;
  name: string;
  status: AttendanceStatus | null;
  remark: string | null;
}

export interface AttendanceRegisterList {
  date: string;
  items: AttendanceRegister[];
}

export interface AttendanceRegisterDetail extends AttendanceRegister {
  date: string;
  students: AttendanceStudent[];
}

/** A register is identified by class + date + period start time. */
export interface AttendanceRegisterKey {
  classId: string;
  date: string;
  startTime: string;
}

export interface SubmitAttendancePayload extends AttendanceRegisterKey {
  entries: { studentId: string; status: AttendanceStatus; remark?: string }[];
}
