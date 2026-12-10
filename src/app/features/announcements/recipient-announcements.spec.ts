import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { SchoolAnnouncementsService } from '@app/core/services/school-announcements.service';
import { RecipientAnnouncementsComponent } from './recipient-announcements';

describe('RecipientAnnouncementsComponent', () => {
  let getAnnouncements: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    getAnnouncements = vi.fn(() => of({
      data: { items: [], total: 0, page: 1, limit: 20, totalPages: 0 },
    }));
    TestBed.configureTestingModule({
      imports: [RecipientAnnouncementsComponent],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { data: { announcementTargets: ['students', 'parents'] } } },
        },
        { provide: SchoolAnnouncementsService, useValue: { getAnnouncements } },
      ],
    });
  });

  it('loads the selected audience and allows switching between student and parent notices', () => {
    const component = TestBed.createComponent(RecipientAnnouncementsComponent).componentInstance;

    expect(getAnnouncements).toHaveBeenLastCalledWith(1, 20, 'students');

    component.selectTarget('parents');
    expect(getAnnouncements).toHaveBeenLastCalledWith(1, 20, 'parents');
  });

  it('shows delivery status and the announcement date and time', () => {
    const component = TestBed.createComponent(RecipientAnnouncementsComponent).componentInstance;

    expect(component.statusLabel('PUBLISHED')).toBe('Delivered');
    expect(component.statusLabel('PENDING')).toBe('Not delivered · Pending');
    expect(component.statusLabel('SCHEDULED')).toBe('Scheduled · Not delivered');
    expect(component.dateTime({
      id: 1,
      title: 'Update',
      message: '',
      publishedAt: '2026-12-10T10:30:00.000Z',
    })).not.toBe('Date unavailable');
  });
});
