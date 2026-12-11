import { Injectable } from '@angular/core';
import { HttpParams } from '@angular/common/http';
import { Observable, forkJoin, map, of, switchMap } from 'rxjs';
import { API } from '../constants/api.constants';
import {
  AnnouncementOption,
  AnnouncementPublishOption,
  CreateSchoolAnnouncementPayload,
  SchoolAnnouncement,
  SchoolAnnouncementOptions,
  SchoolAnnouncementPage,
  SchoolAnnouncementPriority,
  SchoolAnnouncementRecipient,
} from '../models/school-announcement.model';
import { ApiResponse } from '../models/api-response.model';
import { ApiService } from './api.service';

const RECIPIENTS: readonly SchoolAnnouncementRecipient[] = [
  'all',
  'students',
  'teachers',
  'staff',
  'parents',
];
const PRIORITIES: readonly SchoolAnnouncementPriority[] = ['NORMAL', 'URGENT', 'IMPORTANT'];

@Injectable({ providedIn: 'root' })
export class SchoolAnnouncementsService {
  constructor(private readonly api: ApiService) {}

  getOptions(): Observable<ApiResponse<SchoolAnnouncementOptions>> {
    return this.api.get<unknown>(API.SCHOOL.ANNOUNCEMENT_OPTIONS).pipe(
      map((response) => ({
        ...response,
        data: this.parseOptions(response.data),
      })),
    );
  }

  getAnnouncements(
    page: number,
    limit: number,
    target?: SchoolAnnouncementRecipient,
  ): Observable<ApiResponse<SchoolAnnouncementPage>> {
    if (target) {
      return this.getPage(API.SCHOOL.ANNOUNCEMENTS, page, limit, target, 'school');
    }

    return forkJoin({
      school: this.getPage(API.SCHOOL.ANNOUNCEMENTS, 1, limit, undefined, 'school'),
      platform: this.getPage(API.ANNOUNCEMENTS.LIST, 1, limit, undefined, 'super-admin'),
    }).pipe(
      switchMap(({ school, platform }) => {
        const schoolPages = this.getPagesThrough(
          API.SCHOOL.ANNOUNCEMENTS,
          school.data,
          Math.min(page, school.data.totalPages),
          limit,
          'school',
        );
        const platformPages = this.getPagesThrough(
          API.ANNOUNCEMENTS.LIST,
          platform.data,
          Math.min(page, platform.data.totalPages),
          limit,
          'super-admin',
        );

        return forkJoin({ school: schoolPages, platform: platformPages }).pipe(
          map(({ school: schoolItems, platform: platformItems }) => {
            const total = school.data.total + platform.data.total;
            const items = [...schoolItems, ...platformItems]
              .sort((left, right) => this.timestamp(right) - this.timestamp(left))
              .slice((page - 1) * limit, page * limit);

            return {
              ...school,
              data: {
                items,
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
              },
            };
          }),
        );
      }),
    );
  }

  createAnnouncement(
    payload: CreateSchoolAnnouncementPayload,
  ): Observable<ApiResponse<unknown>> {
    return this.api.post<unknown>(API.SCHOOL.CREATE_ANNOUNCEMENT, payload);
  }

  private getPage(
    path: string,
    page: number,
    limit: number,
    target: SchoolAnnouncementRecipient | undefined,
    source: SchoolAnnouncement['source'],
  ): Observable<ApiResponse<SchoolAnnouncementPage>> {
    let params = new HttpParams().set('page', page).set('limit', limit);
    if (target) {
      params = params.set('target', target);
    }

    return this.api.get<SchoolAnnouncementPage>(path, params).pipe(
      map((response) => {
        if (!response.data || !Array.isArray(response.data.items)) {
          throw new Error('Announcements response did not contain a paginated list.');
        }

        return {
          ...response,
          data: {
            ...response.data,
            items: response.data.items.map((item) => this.withSource(item, source)),
          },
        };
      }),
    );
  }

  private getPagesThrough(
    path: string,
    firstPage: SchoolAnnouncementPage,
    throughPage: number,
    limit: number,
    source: SchoolAnnouncement['source'],
  ): Observable<SchoolAnnouncement[]> {
    const remainingPages = Array.from(
      { length: Math.max(0, throughPage - 1) },
      (_, index) => this.getPage(path, index + 2, limit, undefined, source),
    );

    if (remainingPages.length === 0) {
      return of(firstPage.items);
    }

    return forkJoin(remainingPages).pipe(
      map((pages) => [...firstPage.items, ...pages.flatMap((response) => response.data.items)]),
    );
  }

  private withSource(
    item: SchoolAnnouncement,
    source: SchoolAnnouncement['source'],
  ): SchoolAnnouncement {
    if (source === 'school') {
      return { ...item, source };
    }

    const plan = typeof item.targetPlan === 'string'
      ? item.targetPlan
      : item.targetPlan && typeof item.targetPlan === 'object'
        ? item.targetPlan.value ?? item.targetPlan.name ?? null
        : null;
    const audienceLabel = item.audienceType?.toUpperCase() === 'ALL'
      ? 'All schools'
      : plan?.replace(/_/g, ' ') ?? item.audienceLabel ?? 'Schools on selected plan';

    return { ...item, source, target: 'all', audienceLabel };
  }

  private timestamp(announcement: SchoolAnnouncement): number {
    const value = announcement.publishedAt ?? announcement.scheduledAt ?? announcement.createdAt;
    const timestamp = value ? new Date(value).getTime() : 0;
    return Number.isFinite(timestamp) ? timestamp : 0;
  }

  private parseOptions(data: unknown): SchoolAnnouncementOptions {
    if (!data || typeof data !== 'object') {
      throw new Error('Announcement options response was invalid.');
    }

    const options = data as Record<string, unknown>;
    return {
      recipients: this.parseOptionList(options['recipients'], this.normalizeRecipient),
      priorities: this.parseOptionList(options['priorities'], this.normalizePriority),
      publishOptions: this.parseOptionList(options['publishOptions'], this.normalizePublishOption),
    };
  }

  private parseOptionList<T extends string>(
    value: unknown,
    normalize: (value: string, label: string) => T | null,
  ): AnnouncementOption<T>[] {
    if (!Array.isArray(value)) {
      throw new Error('Announcement options response contained an invalid option list.');
    }

    return value.map((option: unknown) => {
      const record = typeof option === 'string'
        ? { value: option, label: this.toLabel(option) }
        : option && typeof option === 'object'
          ? option as Record<string, unknown>
          : null;
      const rawValue = record?.['value'];
      const rawLabel = record?.['label'];
      const label = typeof rawLabel === 'string' ? rawLabel : '';
      const normalized = typeof rawValue === 'string' ? normalize(rawValue, label) : null;

      if (!normalized || !label) {
        throw new Error('Announcement options response contained an unsupported option.');
      }

      return { value: normalized, label };
    });
  }

  private normalizeRecipient(value: string): SchoolAnnouncementRecipient | null {
    const normalized = value.toLowerCase() as SchoolAnnouncementRecipient;
    return RECIPIENTS.includes(normalized) ? normalized : null;
  }

  private normalizePriority(value: string): SchoolAnnouncementPriority | null {
    const normalized = value.toUpperCase() as SchoolAnnouncementPriority;
    return PRIORITIES.includes(normalized) ? normalized : null;
  }

  private normalizePublishOption(
    value: string,
    label: string,
  ): AnnouncementPublishOption | null {
    const normalized = `${value} ${label}`.toLowerCase();
    if (normalized.includes('schedul')) {
      return 'schedule';
    }
    if (normalized.includes('now') || normalized.includes('immediate')) {
      return 'now';
    }
    return null;
  }

  private toLabel(value: string): string {
    return value
      .replace(/[_-]/g, ' ')
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  }
}
