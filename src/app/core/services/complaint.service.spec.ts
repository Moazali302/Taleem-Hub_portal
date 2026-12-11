import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComplaintsService } from './complaint.service';
import { Complaint, ComplaintAttachment } from '../models/Complaint.model';

const COMPLAINT: Complaint = {
  id: '54e00d31-85d1-4376-812f-382a45e7910a',
  complaintNo: 'CMP-2210',
  school: { id: 10, name: 'School Name' },
  subject: 'Complaint subject',
  description: 'Complaint details',
  raisedBy: { id: 55, name: 'Admin Name' },
  priority: 'HIGH',
  status: 'OPEN',
  remarks: null,
  createdAt: '2026-10-24T09:20:00.000Z',
  updatedAt: '2026-10-24T09:20:00.000Z',
};

describe('ComplaintsService', () => {
  let service: ComplaintsService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ComplaintsService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('sends supported list filters and returns the wrapped page', () => {
    let result: unknown;
    service.getComplaints({
      page: 2,
      limit: 20,
      search: 'voucher',
      priority: 'CRITICAL',
      status: 'IN_PROGRESS',
      sortBy: 'updated_at',
      sortOrder: 'ASC',
    }).subscribe((response) => (result = response.data));

    const request = http.expectOne((req) => req.url.endsWith('/SuperAdmin/GetAllSuperAdminComplaints'));
    expect(request.request.method).toBe('GET');
    expect(request.request.params.keys().sort()).toEqual([
      'limit',
      'page',
      'priority',
      'search',
      'sortBy',
      'sortOrder',
      'status',
    ]);
    expect(request.request.params.get('page')).toBe('2');
    expect(request.request.params.get('limit')).toBe('20');
    expect(request.request.params.get('priority')).toBe('CRITICAL');
    expect(request.request.params.get('status')).toBe('IN_PROGRESS');
    expect(request.request.params.get('sortBy')).toBe('updated_at');
    expect(request.request.params.get('sortOrder')).toBe('ASC');

    const page = { items: [COMPLAINT], total: 1, page: 2, limit: 20, totalPages: 1 };
    request.flush({ success: true, message: 'Complaints loaded', data: page });
    expect(result).toEqual(page);
  });

  it('loads one complaint by its UUID', () => {
    let result: Complaint | undefined;
    service.getComplaint(COMPLAINT.id).subscribe((response) => (result = response.data));

    const request = http.expectOne((req) => req.url.endsWith(`/SuperAdmin/GetSuperAdminComplaint/${COMPLAINT.id}`));
    expect(request.request.method).toBe('GET');
    request.flush({ success: true, message: 'Complaint loaded', data: COMPLAINT });
    expect(result).toEqual(COMPLAINT);
  });

  it('patches only the editable complaint fields', () => {
    const payload = { status: 'IN_PROGRESS' as const, remarks: 'Investigating the issue.' };
    let result: Complaint | undefined;
    service.updateComplaint(COMPLAINT.id, payload).subscribe((response) => (result = response.data));

    const request = http.expectOne((req) => req.url.endsWith(`/SuperAdmin/UpdateSuperAdminComplaint/${COMPLAINT.id}`));
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual(payload);
    expect(request.request.body).not.toHaveProperty('schoolId');
    expect(request.request.body).not.toHaveProperty('tenantId');

    const updated = { ...COMPLAINT, ...payload };
    request.flush({ success: true, message: 'Complaint updated', data: updated });
    expect(result).toEqual(updated);
  });

  it('loads the logged-in school complaints with pagination', () => {
    let result: unknown;
    service.getSchoolComplaints(2, 10).subscribe((response) => (result = response.data));

    const request = http.expectOne((req) => req.url.endsWith('/complaints/GetAllAdminComplaints'));
    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('page')).toBe('2');
    expect(request.request.params.get('limit')).toBe('10');
    const page = { items: [COMPLAINT], total: 1, page: 2, limit: 10, totalPages: 1 };
    request.flush({ success: true, message: 'Complaints loaded', data: page });
    expect(result).toEqual(page);
  });

  it('submits the complaint as multipart form data with repeated attachments', () => {
    const first = new File(['image'], 'screen.png', { type: 'image/png' });
    const second = new File(['pdf'], 'details.pdf', { type: 'application/pdf' });
    let result: Complaint | undefined;
    service.createSchoolComplaint({
      subject: 'Attendance issue',
      description: 'Attendance is incorrect.',
      category: 'BUG_TECHNICAL',
      module: 'ATTENDANCE',
      priority: 'HIGH',
      stepsToReproduce: 'Open attendance and select a class.',
      attachments: [first, second],
    }).subscribe((response) => (result = response.data));

    const request = http.expectOne((req) => req.url.endsWith('/complaints/CreateAdminComplaint'));
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toBeInstanceOf(FormData);
    expect(request.request.headers.has('Content-Type')).toBe(false);
    const formData = request.request.body as FormData;
    expect(formData.get('subject')).toBe('Attendance issue');
    expect(formData.get('category')).toBe('BUG_TECHNICAL');
    expect(formData.getAll('attachments')).toEqual([first, second]);
    expect(formData.has('schoolId')).toBe(false);
    request.flush({ success: true, message: 'Complaint created', data: COMPLAINT });
    expect(result).toEqual(COMPLAINT);
  });

  it('downloads attachment content through the authenticated API client', () => {
    const attachment: ComplaintAttachment = {
      fileName: 'screen.png',
      downloadUrl: '/v1/complaints/DownloadAdminComplaintAttachment/1/2',
    };
    let result: Blob | undefined;
    service.downloadAttachment(attachment).subscribe((blob) => (result = blob));

    const request = http.expectOne(
      'http://localhost:3000/v1/complaints/DownloadAdminComplaintAttachment/1/2',
    );
    expect(request.request.method).toBe('GET');
    expect(request.request.responseType).toBe('blob');
    const blob = new Blob(['image'], { type: 'image/png' });
    request.flush(blob);
    expect(result).toBe(blob);
  });
});
