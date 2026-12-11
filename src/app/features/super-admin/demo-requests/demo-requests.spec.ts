import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { SuperAdminDashboardService } from '@app/core/services/super-admin-dashboard.service';
import { SuperAdminService } from '@app/core/services/super-admin.service';
import { ToastService } from '@app/core/services/toast.service';
import { DemoRequestsComponent } from './demo-requests';

describe('DemoRequestsComponent', () => {
  const demoRequest = {
    id: '42',
    name: 'Ahmed Khan',
    email: 'ahmed@example.com',
    phone: '+923001234567',
    instituteName: 'Green Valley School',
    comment: 'Interested in a demo',
    status: 'new' as const,
    createdAt: '2026-12-10T11:00:00.000Z',
  };
  const getDashboard = vi.fn(() => of({
    data: { demoRequests: [demoRequest] },
  }));

  beforeEach(() => {
    getDashboard.mockClear();
    TestBed.configureTestingModule({
      imports: [DemoRequestsComponent],
      providers: [
        provideRouter([]),
        { provide: SuperAdminDashboardService, useValue: { getDashboard } },
        { provide: SuperAdminService, useValue: { updateDemoRequestStatus: vi.fn() } },
        { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn() } },
      ],
    });
  });

  it('loads and maps demo requests from the superadmin dashboard response', () => {
    const fixture = TestBed.createComponent(DemoRequestsComponent);
    fixture.detectChanges();

    expect(getDashboard).toHaveBeenCalledOnce();
    expect(fixture.componentInstance.requests).toEqual([{
      id: '42',
      full_name: 'Ahmed Khan',
      school_name: 'Green Valley School',
      email: 'ahmed@example.com',
      phone: '+923001234567',
      message: 'Interested in a demo',
      status: 'new',
      created_at: '2026-12-10T11:00:00.000Z',
    }]);
  });
});
