import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import {
  SchoolAnnouncement,
  SchoolAnnouncementRecipient,
} from '@app/core/models/school-announcement.model';
import { SchoolAnnouncementsService } from '@app/core/services/school-announcements.service';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';

interface RecipientTab {
  target: SchoolAnnouncementRecipient;
  label: string;
}

const RECIPIENT_LABELS: Record<SchoolAnnouncementRecipient, string> = {
  all: 'Everyone',
  students: 'Students',
  teachers: 'Teachers',
  staff: 'Staff',
  parents: 'Parents',
};

@Component({
  selector: 'app-recipient-announcements',
  standalone: true,
  templateUrl: './recipient-announcements.html',
  styleUrl: './recipient-announcements.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecipientAnnouncementsComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly announcementsService = inject(SchoolAnnouncementsService);

  readonly pageSize = 20;
  readonly tabs = this.getTabs(this.route.snapshot.data['announcementTargets']);
  readonly selectedTarget = signal(this.tabs[0].target);
  readonly announcements = signal<SchoolAnnouncement[]>([]);
  readonly currentPage = signal(1);
  readonly totalPages = signal(1);
  readonly isLoading = signal(false);
  readonly error = signal('');

  constructor() {
    this.loadAnnouncements();
  }

  selectTarget(target: SchoolAnnouncementRecipient): void {
    if (target === this.selectedTarget()) {
      return;
    }

    this.selectedTarget.set(target);
    this.loadAnnouncements(1);
  }

  changePage(page: number): void {
    if (page < 1 || page > this.totalPages() || page === this.currentPage()) {
      return;
    }

    this.loadAnnouncements(page);
  }

  loadAnnouncements(page = this.currentPage()): void {
    this.isLoading.set(true);
    this.error.set('');
    this.announcementsService
      .getAnnouncements(page, this.pageSize, this.selectedTarget())
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: ({ data }) => {
          this.announcements.set(data.items);
          this.currentPage.set(data.page);
          this.totalPages.set(Math.max(1, data.totalPages));
        },
        error: (error: unknown) => this.error.set(getHttpErrorMessage(error)),
      });
  }

  dateTime(announcement: SchoolAnnouncement): string {
    const timestamp = announcement.publishedAt
      ?? announcement.scheduledAt
      ?? announcement.createdAt;
    if (!timestamp) {
      return 'Date unavailable';
    }

    const date = new Date(timestamp);
    return Number.isNaN(date.getTime())
      ? 'Date unavailable'
      : new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      }).format(date);
  }

  statusLabel(status: string | undefined): string {
    switch (status?.toLowerCase()) {
      case 'published':
      case 'delivered':
      case 'sent':
        return 'Delivered';
      case 'scheduled':
        return 'Scheduled · Not delivered';
      case 'draft':
        return 'Not delivered';
      case 'pending':
        return 'Not delivered · Pending';
      case 'failed':
        return 'Not delivered · Failed';
      case 'cancelled':
      case 'canceled':
        return 'Not delivered · Cancelled';
      default:
        return status
          ? status.charAt(0).toUpperCase() + status.slice(1).toLowerCase()
          : 'Status unavailable';
    }
  }

  private getTabs(value: unknown): RecipientTab[] {
    if (!Array.isArray(value) || value.length === 0) {
      throw new Error('Announcement recipient tabs were not configured for this route.');
    }

    return value.map((target: unknown) => {
      if (typeof target !== 'string' || !this.isRecipient(target)) {
        throw new Error('Announcement recipient route contains an unsupported audience.');
      }

      return { target, label: RECIPIENT_LABELS[target] };
    });
  }

  private isRecipient(value: string): value is SchoolAnnouncementRecipient {
    return Object.prototype.hasOwnProperty.call(RECIPIENT_LABELS, value);
  }
}
