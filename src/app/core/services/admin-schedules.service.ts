import { Injectable } from '@angular/core';
import { HttpParams } from '@angular/common/http';
import { EMPTY, Observable, expand, map, reduce } from 'rxjs';
import { ApiService } from './api.service';
import { API } from '../constants/api.constants';
import { ApiResponse } from '../models/api-response.model';
import {
  CreateSchedulePayload,
  ScheduleDetail,
  ScheduleListFilters,
  ScheduleListItem,
  ScheduleListQuery,
  SchedulePage,
  UpdateSchedulePayload,
} from '../models/schedule.model';

/** Largest page size the schedules list endpoint accepts. */
const MAX_PAGE_SIZE = 100;

@Injectable({ providedIn: 'root' })
export class AdminSchedulesService {
  constructor(private readonly api: ApiService) {}

  getAllSchedules(query: ScheduleListQuery): Observable<ApiResponse<SchedulePage>> {
    return this.api.get<SchedulePage>(API.SCHEDULES.LIST, toHttpParams(query));
  }

  getAllMatchingSchedules(filters: ScheduleListFilters = {}): Observable<ScheduleListItem[]> {
    const firstQuery: ScheduleListQuery = { ...filters, page: 1, limit: MAX_PAGE_SIZE };

    return this.getAllSchedules(firstQuery).pipe(
      expand(({ data }) =>
        data.page < data.totalPages
          ? this.getAllSchedules({ ...firstQuery, page: data.page + 1 })
          : EMPTY,
      ),
      map(({ data }) => data.items),
      reduce((all, pageItems) => all.concat(pageItems), [] as ScheduleListItem[]),
    );
  }

  getScheduleById(id: string): Observable<ApiResponse<ScheduleDetail>> {
    return this.api.get<ScheduleDetail>(API.SCHEDULES.GET(id));
  }

  createSchedule(payload: CreateSchedulePayload): Observable<ApiResponse<ScheduleDetail>> {
    return this.api.post<ScheduleDetail>(API.SCHEDULES.CREATE, payload);
  }

  updateSchedule(id: string, payload: UpdateSchedulePayload): Observable<ApiResponse<ScheduleDetail>> {
    return this.api.patch<ScheduleDetail>(API.SCHEDULES.UPDATE(id), payload);
  }
}

/** The backend rejects unknown or empty query params, so only set values that are present. */
function toHttpParams(query: ScheduleListQuery): HttpParams {
  return Object.entries(query).reduce(
    (params, [key, value]) =>
      value === undefined || value === null || value === '' ? params : params.set(key, String(value)),
    new HttpParams(),
  );
}
