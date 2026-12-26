import { ChangeDetectionStrategy, Component, computed, inject, signal, viewChild } from '@angular/core';
import { ToastService } from '@app/core/services/toast.service';
import { downloadCsv } from '@app/shared/utlis/csv-export.util';
import { toDateKey } from '@app/shared/utlis/date.util';
import { ClassAttendanceComponent } from './class-attendance/class-attendance';

type AttendanceTab = 'classes' | 'teachers' | 'leaves';
type TeacherStatus = 'On time' | 'Late' | 'On leave' | 'Not marked';
type LeaveStatus = 'Pending' | 'Approved' | 'Rejected';
type LeaveFilter = 'Pending' | 'Approved' | 'Rejected' | 'All';

interface TeacherAttendance {
  id: string;
  name: string;
  assignment: string;
  markedAt: string | null;
  location: string;
  status: TeacherStatus;
  comment: string;
}

interface LeaveRequest {
  id: string;
  teacher: string;
  assignment: string;
  type: 'Sick leave' | 'Casual leave';
  dates: string;
  duration: string;
  reason: string;
  appliedAt: string;
  status: LeaveStatus;
}

@Component({
  selector: 'app-admin-attendance',
  imports: [ClassAttendanceComponent],
  templateUrl: './admin-attendance.html',
  styleUrl: './admin-attendance.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminAttendanceComponent {
  readonly activeTab = signal<AttendanceTab>('classes');
  readonly selectedDate = signal(new Date());
  readonly dateKey = computed(() => toDateKey(this.selectedDate()));
  private readonly classAttendance = viewChild(ClassAttendanceComponent);
  readonly searchTerm = signal('');
  readonly teacherFilter = signal<TeacherStatus | 'All'>('All');
  readonly leaveFilter = signal<LeaveFilter>('Pending');
  readonly currentPage = signal(1);
  readonly pageSize = 5;
  readonly selectedLeaveId = signal('leave-1');
  readonly rejectionRemark = signal('');

  readonly teachers = signal<TeacherAttendance[]>(createTeacherAttendance());
  readonly leaveRequests = signal<LeaveRequest[]>([
    {
      id: 'leave-1',
      teacher: 'Ayesha Khan',
      assignment: 'Class teacher · 9-B',
      type: 'Sick leave',
      dates: '27–28 Nov 2026',
      duration: '2 days',
      reason: 'Fever and doctor advised rest for two days.',
      appliedAt: '25 Nov',
      status: 'Pending',
    },
    {
      id: 'leave-2',
      teacher: 'Usman Ali',
      assignment: 'Subject teacher',
      type: 'Casual leave',
      dates: '30 Nov 2026',
      duration: '1 day',
      reason: 'Family function out of the city.',
      appliedAt: '25 Nov',
      status: 'Pending',
    },
    {
      id: 'leave-3',
      teacher: 'Sara Ahmed',
      assignment: 'Class teacher · 10-A',
      type: 'Sick leave',
      dates: '24 Nov 2026',
      duration: '1 day',
      reason: 'Medical appointment.',
      appliedAt: '23 Nov',
      status: 'Approved',
    },
    {
      id: 'leave-4',
      teacher: 'Bilal Hussain',
      assignment: 'Subject teacher',
      type: 'Casual leave',
      dates: '20 Nov 2026',
      duration: '1 day',
      reason: 'Personal work.',
      appliedAt: '19 Nov',
      status: 'Rejected',
    },
  ]);

  readonly filteredTeachers = computed(() => {
    const search = this.searchTerm().trim().toLowerCase();
    return this.teachers().filter((teacher) => {
      const matchesSearch = !search ||
        `${teacher.name} ${teacher.assignment} ${teacher.location}`.toLowerCase().includes(search);
      const matchesStatus = this.teacherFilter() === 'All' ||
        teacher.status === this.teacherFilter();
      return matchesSearch && matchesStatus;
    });
  });

  readonly filteredLeaves = computed(() => {
    const search = this.searchTerm().trim().toLowerCase();
    return this.leaveRequests().filter((request) => {
      const matchesSearch = !search ||
        `${request.teacher} ${request.assignment} ${request.type}`.toLowerCase().includes(search);
      const matchesStatus = this.leaveFilter() === 'All' ||
        request.status === this.leaveFilter();
      return matchesSearch && matchesStatus;
    });
  });

  readonly visibleTeachers = computed(() =>
    this.filteredTeachers().slice((this.currentPage() - 1) * this.pageSize, this.currentPage() * this.pageSize),
  );
  readonly visibleLeaves = computed(() =>
    this.filteredLeaves().slice(
      (this.currentPage() - 1) * this.activePageSize(),
      this.currentPage() * this.activePageSize(),
    ),
  );
  readonly selectedLeave = computed(() =>
    this.leaveRequests().find((request) => request.id === this.selectedLeaveId()) ??
    this.leaveRequests().find((request) => request.status === 'Pending') ??
    this.leaveRequests()[0],
  );
  readonly pendingLeaveCount = computed(() =>
    this.leaveRequests().filter((request) => request.status === 'Pending').length,
  );
  readonly pageCount = computed(() => {
    const total = this.activeTab() === 'teachers'
      ? this.filteredTeachers().length
      : this.filteredLeaves().length;
    return Math.max(1, Math.ceil(total / this.activePageSize()));
  });
  readonly pages = computed(() => Array.from({ length: this.pageCount() }, (_, index) => index + 1));
  readonly dateLabel = computed(() =>
    new Intl.DateTimeFormat('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(this.selectedDate()),
  );
  readonly rangeLabel = computed(() => {
    const total = this.activeTab() === 'teachers'
      ? this.filteredTeachers().length
      : this.filteredLeaves().length;
    const pageSize = this.activePageSize();
    const first = total === 0 ? 0 : (this.currentPage() - 1) * pageSize + 1;
    const last = Math.min(this.currentPage() * pageSize, total);
    return `Showing ${first} to ${last} of ${total}`;
  });

  private readonly toaster = inject(ToastService);

  setTab(tab: AttendanceTab): void {
    this.activeTab.set(tab);
    this.searchTerm.set('');
    this.currentPage.set(1);
    this.teacherFilter.set('All');
    this.leaveFilter.set('Pending');
  }

  changeDate(offset: number): void {
    const date = new Date(this.selectedDate());
    date.setDate(date.getDate() + offset);
    this.selectedDate.set(date);
    this.toaster.info(`Attendance date changed to ${this.dateLabel()}.`);
  }

  setSearch(value: string): void {
    this.searchTerm.set(value);
    this.currentPage.set(1);
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.pageCount() || page === this.currentPage()) return;
    this.currentPage.set(page);
  }

  setTeacherFilter(filter: TeacherStatus | 'All'): void {
    this.teacherFilter.set(filter);
    this.currentPage.set(1);
  }

  setLeaveFilter(filter: LeaveFilter): void {
    this.leaveFilter.set(filter);
    this.currentPage.set(1);
  }

  selectLeave(id: string): void {
    this.selectedLeaveId.set(id);
    this.rejectionRemark.set('');
  }

  reviewLeave(id: string): void {
    this.selectLeave(id);
    this.setTab('leaves');
    this.selectedLeaveId.set(id);
  }

  decideLeave(id: string, decision: 'Approved' | 'Rejected'): void {
    if (decision === 'Rejected' && !this.rejectionRemark().trim()) {
      this.toaster.error('Add a reason before rejecting this leave request.');
      return;
    }

    const request = this.leaveRequests().find((item) => item.id === id);
    if (!request || request.status !== 'Pending') return;

    this.leaveRequests.update((requests) =>
      requests.map((item) => item.id === id ? { ...item, status: decision } : item),
    );
    this.rejectionRemark.set('');
    this.toaster.success(`Leave request ${decision.toLowerCase()}.`);
  }

  exportReport(): void {
    try {
      if (this.activeTab() === 'classes') {
        this.classAttendance()?.exportReport();
      } else if (this.activeTab() === 'teachers') {
        downloadCsv('teacher-attendance.csv', [
          { header: 'Teacher', value: (row: TeacherAttendance) => row.name },
          { header: 'Assignment', value: (row: TeacherAttendance) => row.assignment },
          { header: 'Marked at', value: (row: TeacherAttendance) => row.markedAt ?? '—' },
          { header: 'Location', value: (row: TeacherAttendance) => row.location },
          { header: 'Status', value: (row: TeacherAttendance) => row.status },
          { header: 'Comment', value: (row: TeacherAttendance) => row.comment },
        ], this.teachers());
      } else {
        downloadCsv('leave-requests.csv', [
          { header: 'Teacher', value: (row: LeaveRequest) => row.teacher },
          { header: 'Type', value: (row: LeaveRequest) => row.type },
          { header: 'Dates', value: (row: LeaveRequest) => row.dates },
          { header: 'Duration', value: (row: LeaveRequest) => row.duration },
          { header: 'Status', value: (row: LeaveRequest) => row.status },
          { header: 'Reason', value: (row: LeaveRequest) => row.reason },
        ], this.leaveRequests());
      }
      this.toaster.success('Attendance report downloaded successfully.');
    } catch {
      this.toaster.error('Unable to download the attendance report. Please try again.');
    }
  }

  private activePageSize(): number {
    return this.activeTab() === 'teachers' ? this.pageSize : 4;
  }
}

function createTeacherAttendance(): TeacherAttendance[] {
  const samples: TeacherAttendance[] = [
    { id: 'teacher-1', name: 'Ayesha Khan', assignment: 'Class teacher · 8-A', markedAt: '07:52 AM', location: 'Inside campus', status: 'On time', comment: '' },
    { id: 'teacher-2', name: 'Usman Ali', assignment: 'Class teacher · 9-B', markedAt: '08:24 AM', location: 'Inside campus', status: 'Late', comment: 'Heavy traffic on the way to school.' },
    { id: 'teacher-3', name: 'Sara Ahmed', assignment: 'Subject teacher', markedAt: '07:58 AM', location: 'Outside campus · 3.2 km', status: 'On time', comment: 'Flagged: marked away from school.' },
    { id: 'teacher-4', name: 'Bilal Hussain', assignment: 'Class teacher · 10-A', markedAt: null, location: '—', status: 'On leave', comment: 'Sick leave · approved.' },
    { id: 'teacher-5', name: 'Nadia Iqbal', assignment: 'Subject teacher', markedAt: null, location: '—', status: 'Not marked', comment: 'No check-in or leave request.' },
  ];
  const additionalStatuses: TeacherStatus[] = [
    ...Array.from({ length: 35 }, () => 'On time' as const),
    ...Array.from({ length: 3 }, () => 'Late' as const),
    ...Array.from({ length: 2 }, () => 'On leave' as const),
    'Not marked',
  ];

  additionalStatuses.forEach((status, index) => {
    const number = index + 6;
    samples.push({
      id: `teacher-${number}`,
      name: `Teacher ${String(number).padStart(2, '0')}`,
      assignment: number % 2 ? `Class teacher · ${6 + (number % 5)}-A` : 'Subject teacher',
      markedAt: status === 'On time' || status === 'Late'
        ? status === 'Late' ? '08:18 AM' : '07:55 AM'
        : null,
      location: status === 'On time' || status === 'Late' ? 'Inside campus' : '—',
      status,
      comment: status === 'Late' ? 'Arrived after the check-in time.' : '',
    });
  });
  return samples;
}
