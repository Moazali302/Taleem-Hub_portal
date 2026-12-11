import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ApiResponse } from '../models/api-response.model';
import { SchoolAnnouncementPage } from '../models/school-announcement.model';
import { SchoolAnnouncementsService } from './school-announcements.service';

describe('SchoolAnnouncementsService', () => {
  let service: SchoolAnnouncementsService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(SchoolAnnouncementsService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads recipient-filtered school announcements from the school endpoint', () => {
    service.getAnnouncements(1, 20, 'teachers').subscribe();

    const request = http.expectOne((req) => req.url.endsWith('/school/announcements/GetAllSchoolAnnouncements'));
    expect(request.request.method).toBe('GET');
    expect(request.request.params.keys().sort()).toEqual(['limit', 'page', 'target']);
    expect(request.request.params.get('target')).toBe('teachers');
    request.flush({
      success: true,
      message: 'Announcements loaded',
      data: { items: [], total: 0, page: 1, limit: 20, totalPages: 0 },
    });
  });

  it('combines school and Super Admin announcements for All', () => {
    let result: ApiResponse<SchoolAnnouncementPage> | undefined;
    service.getAnnouncements(1, 20).subscribe((response) => (result = response));

    const schoolRequest = http.expectOne((req) => req.url.endsWith('/school/announcements/GetAllSchoolAnnouncements'));
    const platformRequest = http.expectOne((req) => req.url.endsWith('/announcements/GetSchoolAnnouncements'));
    expect(schoolRequest.request.params.has('target')).toBe(false);
    expect(platformRequest.request.params.has('target')).toBe(false);

    schoolRequest.flush({
      success: true,
      message: 'School announcements loaded',
      data: {
        items: [{
          id: 1,
          title: 'School update',
          message: 'School message',
          target: 'teachers',
          status: 'PUBLISHED',
          createdAt: '2026-12-01T10:00:00.000Z',
        }],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      },
    });
    platformRequest.flush({
      success: true,
      message: 'Platform announcements loaded',
      data: {
        items: [{
          id: 2,
          title: 'Platform update',
          message: 'Platform message',
          target: 'all',
          audienceType: 'ALL',
          status: 'PUBLISHED',
          publishedAt: '2026-12-02T10:00:00.000Z',
        }],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      },
    });

    expect(result?.data.items.map((item) => item.title)).toEqual([
      'Platform update',
      'School update',
    ]);
    expect(result?.data.items[0].source).toBe('super-admin');
    expect(result?.data.items[0].audienceLabel).toBe('All schools');
    expect(result?.data.total).toBe(2);
  });
});
