import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import {
  SchoolAnnouncement,
  SchoolAnnouncementPage,
} from '@app/core/models/school-announcement.model';
import { SchoolAnnouncementsService } from '@app/core/services/school-announcements.service';
import { ToastService } from '@app/core/services/toast.service';
import { AdminAnnouncementsComponent } from './admin-announcements';

const ANNOUNCEMENTS: SchoolAnnouncement[] = [
  { id: 1, title: 'For teachers', message: '', target: 'teachers' },
  { id: 2, title: 'For students', message: '', target: 'students' },
  { id: 3, title: 'For everyone', message: '', target: 'all' },
  { id: 4, title: 'From Super Admin', message: '', audienceType: 'PLAN', targetPlan: 'premium' },
];

const PAGE: SchoolAnnouncementPage = {
  items: ANNOUNCEMENTS,
  total: ANNOUNCEMENTS.length,
  page: 1,
  limit: 20,
  totalPages: 1,
};

describe('AdminAnnouncementsComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AdminAnnouncementsComponent],
      providers: [
        {
          provide: SchoolAnnouncementsService,
          useValue: {
            getAnnouncements: () => of({ data: PAGE }),
            getOptions: () => of({ data: { recipients: [], priorities: [], publishOptions: [] } }),
            createAnnouncement: () => of({ data: {} }),
          },
        },
        { provide: ToastService, useValue: { success: () => {}, error: () => {} } },
      ],
    });
  });

  it('shows every announcement on All and filters role tabs locally', () => {
    const component = TestBed.createComponent(AdminAnnouncementsComponent).componentInstance;

    expect(component.visibleAnnouncements()).toEqual(ANNOUNCEMENTS);

    component.selectTarget('teachers');
    expect(component.visibleAnnouncements().map((item) => item.id)).toEqual([1, 3]);

    component.selectTarget('students');
    expect(component.visibleAnnouncements().map((item) => item.id)).toEqual([2, 3]);

    component.selectTarget(null);
    expect(component.visibleAnnouncements()).toEqual(ANNOUNCEMENTS);
  });

  it('labels sent announcements as delivered and includes the date and time', () => {
    const component = TestBed.createComponent(AdminAnnouncementsComponent).componentInstance;

    expect(component.statusLabel('PUBLISHED')).toBe('Delivered');
    expect(component.statusLabel('FAILED')).toBe('Not delivered · Failed');
    expect(component.statusLabel('SCHEDULED')).toBe('Scheduled');
    expect(component.announcementDate({
      id: 1,
      title: 'Update',
      message: '',
      publishedAt: '2026-12-10T10:30:00.000Z',
      scheduledAt: '2026-12-11T10:30:00.000Z',
      status: 'PUBLISHED',
    })).not.toBe('Date unavailable');
  });
});
