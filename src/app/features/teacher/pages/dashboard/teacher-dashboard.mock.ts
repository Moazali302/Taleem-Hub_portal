import { TeacherDashboardData } from '@app/core/models/teacher-dashboard.model';

/** Dummy data until the teacher dashboard API is available. */
export const TEACHER_DASHBOARD_MOCK: TeacherDashboardData = {
  attendance: {
    checkInTime: '07:52',
    locationVerified: true,
    monthPercent: 95,
    present: 19,
    late: 1,
    absent: 0,
  },
  timetable: [
    { id: 'p1', startTime: '08:00', endTime: '08:40', className: '8-A', subject: 'Mathematics', room: 'Room 12', students: 32 },
    { id: 'p2', startTime: '08:40', endTime: '09:20', className: '9-B', subject: 'Mathematics', room: 'Room 08', students: 35 },
    { id: 'p3', startTime: '10:00', endTime: '10:40', className: '10-A', subject: 'Mathematics', room: 'Lab 02', students: 30 },
    { id: 'p4', startTime: '11:20', endTime: '12:00', className: '8-A', subject: 'Mathematics', room: 'Room 12', students: 32 },
  ],
  stats: [
    { id: 'classes', label: 'My Classes', value: 3, caption: '8-A · 9-B · 10-A', icon: 'classes', tone: 'indigo' },
    { id: 'students', label: 'Students', value: 97, caption: 'Across all your classes', icon: 'students', tone: 'teal' },
    {
      id: 'results',
      label: 'Results to Submit',
      value: 2,
      caption: 'Due soon · 20 Dec',
      icon: 'results',
      tone: 'amber',
      captionTone: 'danger',
      highlighted: true,
    },
    {
      id: 'leaves',
      label: 'Leaves Left',
      value: 8,
      caption: 'Of 12 this year',
      icon: 'leaves',
      tone: 'green',
      captionTone: 'success',
    },
  ],
  pendingTasks: [
    { id: 't1', title: 'Submit Mid-Term results · 9-B', meta: 'Mathematics', badge: '2 days', badgeTone: 'danger' },
    { id: 't2', title: 'Submit Mid-Term results · 10-A', meta: 'Mathematics', badge: '4 days', badgeTone: 'warning' },
    { id: 't3', title: 'Mark register · 8-A', meta: 'Period 4 · 11:20 AM', badge: 'Today', badgeTone: 'info' },
  ],
  classAttendance: [
    { className: '8-A', students: 32, percent: 94 },
    { className: '10-A', students: 30, percent: 93 },
    { className: '9-B', students: 35, percent: 77 },
  ],
  announcements: [
    { id: 'a1', title: 'Winter break starts 24 Dec', meta: 'Posted today', badge: 'New', badgeTone: 'success' },
    { id: 'a2', title: 'Parent-teacher meeting', meta: '20 Dec', badge: 'Soon', badgeTone: 'warning' },
    { id: 'a3', title: 'Result deadline', meta: '22 Dec', badge: 'Reminder', badgeTone: 'info' },
  ],
};
