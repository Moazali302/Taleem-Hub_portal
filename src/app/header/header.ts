import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  Output,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, Subscription } from 'rxjs';
import { AuthService } from '../core/auth/auth.service';
import { User, LanguageOption, UserProfile } from '../core/models/user.model';
import { getHttpErrorMessage } from '../shared/utlis/http-error.util';

type ProfileState = 'idle' | 'loading' | 'error' | 'ready';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './header.html',
  styleUrl: './header.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeaderComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  @Input({ required: true }) currentUser!: User;
  @Input() languages: LanguageOption[] = [{ code: 'en', label: 'English' }];
  @Input() activeLanguage = 'en';
  @Input() searchPlaceholder = 'Search...';

  /** Set to true on pages that need the search input; hidden by default to match this layout */
  @Input() showSearch = false;
  @Input() unreadNotifications = 0;
  @Output() notificationsClick = new EventEmitter<void>();
  @Output() searchChange = new EventEmitter<string>();
  @Output() languageChange = new EventEmitter<string>();

  isLanguageMenuOpen = false;
  readonly isProfileOpen = signal(false);
  readonly profile = signal<UserProfile | null>(null);
  readonly profileState = signal<ProfileState>('idle');
  readonly profileError = signal('');
  readonly todayLabel = new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date());
  readonly displayedName = computed(() => this.profile()?.name || this.currentUser?.name || 'User');
  readonly displayedRole = computed(() => this.profile()?.role || this.currentUser?.role || '');
  readonly displayedEmail = computed(() => this.profile()?.email || this.currentUser?.email || '');
  readonly displayedInitials = computed(() =>
    this.getInitials(this.profile()?.name || this.currentUser?.name || ''),
  );
  readonly lastLogin = computed(() => this.formatLastLogin(this.profile()?.lastLogin));
  private profileRequest?: Subscription;

  constructor(private readonly elementRef: ElementRef<HTMLElement>) {}

  onSearchInput(value: string): void {
    this.searchChange.emit(value);
  }

  toggleLanguageMenu(): void {
    this.isLanguageMenuOpen = !this.isLanguageMenuOpen;
    this.isProfileOpen.set(false);
  }

  selectLanguage(language: LanguageOption): void {
    this.isLanguageMenuOpen = false;
    this.languageChange.emit(language.code);
  }

  get activeLanguageLabel(): string {
    return this.languages.find((lang) => lang.code === this.activeLanguage)?.label ?? '';
  }

  toggleProfile(): void {
    this.isLanguageMenuOpen = false;
    if (this.isProfileOpen()) {
      this.isProfileOpen.set(false);
      return;
    }

    this.isProfileOpen.set(true);
    this.loadProfile();
  }

  loadProfile(): void {
    this.profileRequest?.unsubscribe();
    this.profileError.set('');
    this.profileState.set('loading');
    this.profileRequest = this.authService
      .getProfile()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          if (this.profileState() === 'loading') {
            this.profileState.set(this.profile() ? 'ready' : 'idle');
          }
        }),
      )
      .subscribe({
        next: ({ data }) => {
          this.profile.set(data);
          this.profileState.set('ready');
        },
        error: (error: unknown) => {
          this.profileState.set('error');
          this.profileError.set(getHttpErrorMessage(error));
        },
      });
  }

  logout(): void {
    this.isProfileOpen.set(false);
    this.authService.logout();
    void this.router.navigate(['/auth/login']);
  }

  @HostListener('document:click', ['$event.target'])
  onDocumentClick(target: EventTarget | null): void {
    if (target instanceof Node && !this.elementRef.nativeElement.contains(target)) {
      this.isLanguageMenuOpen = false;
      this.isProfileOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.isLanguageMenuOpen = false;
    this.isProfileOpen.set(false);
  }

  private getInitials(name: string): string {
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join('')
      .toUpperCase() || 'U';
  }

  private formatLastLogin(value: string | null | undefined): { time: string; date: string } | null {
    if (!value) {
      return null;
    }
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return null;
    }

    const now = new Date();
    const isToday = date.getFullYear() === now.getFullYear()
      && date.getMonth() === now.getMonth()
      && date.getDate() === now.getDate();

    return {
      time: `${isToday ? 'Today, ' : ''}${new Intl.DateTimeFormat('en-US', {
        hour: '2-digit',
        minute: '2-digit',
      }).format(date)}`,
      date: new Intl.DateTimeFormat('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(date),
    };
  }
}