import { Injectable } from '@angular/core';
import { HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API } from '../constants/api.constants';
import { ApiResponse } from '../models/api-response.model';
import { SuperAdminDashboard } from '../models/super-admin-dashboard.model';
import { SuperAdminRevenueAnalytics } from '../models/super-admin-revenue.model';
import { ApiService } from './api.service';

export interface SuperAdminDashboardQuery {
  recentSchoolsLimit?: number;
  demoRequestsLimit?: number;
  activityLimit?: number;
  expiringLimit?: number;
}

@Injectable({ providedIn: 'root' })
export class SuperAdminDashboardService {
  constructor(private readonly api: ApiService) {}

  getDashboard(
    query: SuperAdminDashboardQuery = {},
  ): Observable<ApiResponse<SuperAdminDashboard>> {
    const params = new HttpParams()
      .set('recentSchoolsLimit', query.recentSchoolsLimit ?? 5)
      .set('demoRequestsLimit', query.demoRequestsLimit ?? 5)
      .set('activityLimit', query.activityLimit ?? 10)
      .set('expiringLimit', query.expiringLimit ?? 10);

    return this.api.get<SuperAdminDashboard>(API.SUPER_ADMIN.DASHBOARD, params);
  }

  getRevenueAnalytics(months = 6): Observable<ApiResponse<SuperAdminRevenueAnalytics>> {
    const params = new HttpParams().set('months', months);
    return this.api.get<SuperAdminRevenueAnalytics>(API.SUPER_ADMIN.REVENUE_ANALYTICS, params);
  }
}
