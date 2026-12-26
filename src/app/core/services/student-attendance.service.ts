import { Injectable } from '@angular/core';
import { HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API } from '../constants/api.constants';
import { ApiResponse } from '../models/api-response.model';
import {
  AttendanceRegisterDetail,
  AttendanceRegisterKey,
  AttendanceRegisterList,
  SubmitAttendancePayload,
} from '../models/student-attendance.model';
import { ApiService } from './api.service';

/** Used by both portals: the backend limits teachers to their own periods. */
@Injectable({ providedIn: 'root' })
export class StudentAttendanceService {
  constructor(private readonly api: ApiService) {}

  getAttendanceRegisters(date: string): Observable<ApiResponse<AttendanceRegisterList>> {
    return this.api.get<AttendanceRegisterList>(
      API.STUDENT_ATTENDANCE.REGISTERS,
      new HttpParams().set('date', date),
    );
  }

  getAttendanceRegister({
    classId,
    date,
    startTime,
  }: AttendanceRegisterKey): Observable<ApiResponse<AttendanceRegisterDetail>> {
    return this.api.get<AttendanceRegisterDetail>(
      API.STUDENT_ATTENDANCE.REGISTER,
      new HttpParams({ fromObject: { classId, date, startTime } }),
    );
  }

  submitAttendanceRegister(
    payload: SubmitAttendancePayload,
  ): Observable<ApiResponse<AttendanceRegisterDetail>> {
    return this.api.put<AttendanceRegisterDetail>(API.STUDENT_ATTENDANCE.SUBMIT, payload);
  }
}
