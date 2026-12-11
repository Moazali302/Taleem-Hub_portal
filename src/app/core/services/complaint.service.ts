import { Injectable } from '@angular/core';
import { HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API } from '../constants/api.constants';
import { ApiResponse } from '../models/api-response.model';
import {
  Complaint,
  ComplaintAttachment,
  ComplaintListQuery,
  ComplaintPage,
  CreateComplaintPayload,
  UpdateComplaintPayload,
} from '../models/Complaint.model';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class ComplaintsService {
  constructor(private readonly api: ApiService) {}

  getSchoolComplaints(page: number, limit: number): Observable<ApiResponse<ComplaintPage>> {
    const params = new HttpParams().set('page', page).set('limit', limit);
    return this.api.get<ComplaintPage>(API.COMPLAINTS.LIST, params);
  }

  createSchoolComplaint(payload: CreateComplaintPayload): Observable<ApiResponse<Complaint>> {
    const formData = new FormData();
    formData.append('subject', payload.subject);
    formData.append('description', payload.description);
    formData.append('category', payload.category);
    formData.append('module', payload.module);
    formData.append('priority', payload.priority);

    if (payload.stepsToReproduce) {
      formData.append('stepsToReproduce', payload.stepsToReproduce);
    }
    payload.attachments?.forEach((file) => formData.append('attachments', file));

    return this.api.post<Complaint>(API.COMPLAINTS.CREATE, formData);
  }

  downloadAttachment(attachment: ComplaintAttachment): Observable<Blob> {
    return this.api.getBlob(attachment.downloadUrl);
  }

  getComplaints(query: ComplaintListQuery): Observable<ApiResponse<ComplaintPage>> {
    let params = new HttpParams()
      .set('page', query.page)
      .set('limit', query.limit)
      .set('sortBy', query.sortBy)
      .set('sortOrder', query.sortOrder);

    if (query.search) {
      params = params.set('search', query.search);
    }
    if (query.priority) {
      params = params.set('priority', query.priority);
    }
    if (query.status) {
      params = params.set('status', query.status);
    }

    return this.api.get<ComplaintPage>(API.SUPER_ADMIN.COMPLAINTS, params);
  }

  getComplaint(id: string): Observable<ApiResponse<Complaint>> {
    return this.api.get<Complaint>(API.SUPER_ADMIN.COMPLAINT(id));
  }

  updateComplaint(
    id: string,
    payload: UpdateComplaintPayload,
  ): Observable<ApiResponse<Complaint>> {
    return this.api.patch<Complaint>(API.SUPER_ADMIN.UPDATE_COMPLAINT(id), payload);
  }
}
