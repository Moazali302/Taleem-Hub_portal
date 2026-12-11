import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { finalize, Subscription } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  Complaint,
  ComplaintAttachment,
  ComplaintPage,
  COMPLAINT_STATUS_LABELS,
  COMPLAINT_STATUS_OPTIONS,
} from '@app/core/models/Complaint.model';
import { ComplaintsService } from '@app/core/services/complaint.service';
import { ToastService } from '@app/core/services/toast.service';
import { getHttpErrorMessage } from '@app/shared/utlis/http-error.util';
import { downloadBlob } from '@app/shared/utlis/file-download.util';

type ComplaintTab = 'received' | 'mine' | 'assigned';

const COMPLAINT_TABS: { id: ComplaintTab; label: string }[] = [
  { id: 'received', label: 'Received' },
  { id: 'mine', label: 'My Complaints' },
  { id: 'assigned', label: 'Assigned to Super Admin' },
];

@Component({
  selector: 'app-admin-complaints',
  standalone: true,
  imports: [DatePipe, RouterLink],
  templateUrl: './admin-complaints.html',
  styleUrl: './admin-complaints.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminComplaintsComponent {
  private readonly complaintsService = inject(ComplaintsService);
  private readonly toaster = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly pageSize = 10;
  readonly Math = Math;
  readonly tabs = COMPLAINT_TABS;
  readonly statusOptions = COMPLAINT_STATUS_OPTIONS;
  readonly complaints = signal<Complaint[]>([]);
  readonly page = signal(1);
  readonly total = signal(0);
  readonly totalPages = signal(1);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');
  readonly searchTerm = signal('');
  readonly activeTab = signal<ComplaintTab>('received');
  readonly requesterFilter = signal('');
  readonly statusFilter = signal('');
  readonly selectedComplaint = signal<Complaint | null>(null);
  readonly downloadingAttachment = signal<string | null>(null);
  private listRequest?: Subscription;
  readonly visibleComplaints = computed(() => {
    const search = this.searchTerm().trim().toLowerCase();
    const status = this.statusFilter();
    const activeTab = this.activeTab();
    return this.complaints().filter((complaint) => {
      const requesterRole = complaint.raisedBy?.role?.toLowerCase();
      const matchesTab = activeTab === 'received'
        ? requesterRole === 'student' || requesterRole === 'teacher'
        : activeTab === 'mine'
          ? requesterRole === 'admin'
          : false;
      const matchesSearch = !search || [
        complaint.id,
        complaint.complaintNo,
        complaint.subject,
        complaint.category,
        complaint.adminName,
        complaint.schoolName,
        complaint.raisedBy?.name,
      ].some((value) => value?.toLowerCase().includes(search));
      const requester = this.requesterFilter();
      const matchesRequester = !requester || requesterRole === requester;
      return matchesTab && matchesSearch && matchesRequester && (!status || complaint.status === status);
    });
  });

  constructor() {
    this.loadComplaints();
  }

  loadComplaints(page = this.page()): void {
    this.listRequest?.unsubscribe();
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.listRequest = this.complaintsService
      .getSchoolComplaints(page, this.pageSize)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: ({ data }: { data: ComplaintPage }) => {
          this.complaints.set(data.items);
          this.page.set(data.page);
          this.total.set(data.total);
          this.totalPages.set(Math.max(1, data.totalPages));
        },
        error: (error: unknown) => this.errorMessage.set(getHttpErrorMessage(error)),
      });
  }

  onSearch(event: Event): void {
    this.searchTerm.set((event.target as HTMLInputElement).value);
  }

  selectTab(tab: ComplaintTab): void {
    this.activeTab.set(tab);
    this.requesterFilter.set('');
  }

  onStatusChange(event: Event): void {
    this.statusFilter.set((event.target as HTMLSelectElement).value);
  }

  onRequesterChange(event: Event): void {
    this.requesterFilter.set((event.target as HTMLSelectElement).value);
  }

  changePage(page: number): void {
    if (page >= 1 && page <= this.totalPages() && page !== this.page() && !this.isLoading()) {
      this.loadComplaints(page);
    }
  }

  openDetails(complaint: Complaint): void {
    this.selectedComplaint.set(complaint);
  }

  closeDetails(): void {
    this.selectedComplaint.set(null);
  }

  statusLabel(status: Complaint['status']): string {
    return COMPLAINT_STATUS_LABELS[status] ?? status;
  }

  requesterRole(complaint: Complaint): string {
    const role = complaint.raisedBy?.role?.toLowerCase();
    if (role === 'student' || role === 'teacher') {
      return role.charAt(0).toUpperCase() + role.slice(1);
    }
    return role === 'admin' ? 'Admin' : '—';
  }

  optionLabel(value: string | undefined): string {
    return value
      ? value.toLowerCase().split('_').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' ')
      : '—';
  }

  downloadAttachment(attachment: ComplaintAttachment): void {
    const key = attachment.id ?? attachment.downloadUrl;
    if (this.downloadingAttachment()) {
      return;
    }
    this.downloadingAttachment.set(key);
    this.complaintsService
      .downloadAttachment(attachment)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.downloadingAttachment.set(null)),
      )
      .subscribe({
        next: (blob) => downloadBlob(blob, attachment.fileName),
        error: (error: unknown) => this.toaster.error(getHttpErrorMessage(error)),
      });
  }

  attachmentKey(attachment: ComplaintAttachment): string {
    return attachment.id ?? attachment.downloadUrl;
  }
}
