import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../core/auth/auth.service';
import { User } from '../core/models/user.model';
import { HeaderComponent } from './header';

describe('HeaderComponent', () => {
  let fixture: ComponentFixture<HeaderComponent>;
  let authService: { getProfile: ReturnType<typeof vi.fn>; logout: ReturnType<typeof vi.fn> };
  let router: { navigate: ReturnType<typeof vi.fn> };
  const currentUser: User = {
    id: '1',
    name: 'Initial User',
    email: 'initial@example.com',
    role: 'Admin',
    initials: 'IU',
  };

  beforeEach(async () => {
    authService = {
      getProfile: vi.fn(() => of({
        success: true,
        message: 'Profile loaded',
        data: {
          name: 'Muaz Ali',
          email: 'muaz.ali@example.com',
          role: 'ADMIN',
          lastLogin: '2026-12-10T04:42:00.000Z',
        },
      })),
      logout: vi.fn(),
    };
    router = { navigate: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [HeaderComponent],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: Router, useValue: router },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(HeaderComponent);
    fixture.componentRef.setInput('currentUser', currentUser);
    fixture.detectChanges();
  });

  it('fetches and displays the profile when the profile menu opens', () => {
    fixture.nativeElement.querySelector('.app-header__profile-trigger').click();
    fixture.detectChanges();

    expect(authService.getProfile).toHaveBeenCalledOnce();
    expect(fixture.nativeElement.textContent).toContain('Muaz Ali');
    expect(fixture.nativeElement.textContent).toContain('muaz.ali@example.com');
    expect(fixture.nativeElement.textContent).toContain('Last login');
    expect(fixture.nativeElement.textContent).toContain('10 Dec 2026');
  });

  it('uses the existing logout flow and navigates to login', () => {
    fixture.componentInstance.logout();

    expect(authService.logout).toHaveBeenCalledOnce();
    expect(router.navigate).toHaveBeenCalledWith(['/auth/login']);
  });
});
