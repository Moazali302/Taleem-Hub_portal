import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from '@shared/components/sidebar/sidebar';
import { HeaderComponent } from '@app/header/header';
import { User, LanguageOption } from '../../../core/models/user.model';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  selector: 'app-teacher-layout',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, HeaderComponent],
  templateUrl: './teacher-layout.component.html',
  styleUrl: './teacher-layout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeacherLayoutComponent {
  private readonly authService = inject(AuthService);
  readonly currentUser: User = this.buildCurrentUser();

  languages: LanguageOption[] = [{ code: 'en', label: 'English' }];
  activeLanguage = 'en';

  onSearch(term: string): void {
    // TODO: wire up to search service
  }

  onLanguageChange(code: string): void {
    // TODO: wire up to i18n service
  }

  private buildCurrentUser(): User {
    const stored = this.authService.getCurrentUser();
    const role = this.authService.getRole();
    const name = stored?.name || 'Teacher';
    return {
      id: stored?.id || 'teacher',
      name,
      email: stored?.email || '',
      role: stored?.role || role || 'Teacher',
      avatarUrl: stored?.avatarUrl,
      initials: name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase(),
    };
  }
}
