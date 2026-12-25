import { Routes } from '@angular/router';
import {AdminDashboardComponent} from './admin-dashboard/admin-dashboard';
import { TeacherListingComponent} from './teacher-listing/teacher-listing';
import { TeacherCreatePageComponent } from './add-teacher/teacher-create-page';
import { StudentListingComponent } from './student-listing/student-listing';
import { StudentCreatePageComponent } from './add-student/student-create-page';
import { AdminFeesComponent } from './fees/admin-fees';
import { AdminAnalyticsComponent } from './analytics/admin-analytics';
import { AdminAttendanceComponent } from './attendance/admin-attendance';
import { AdminAnnouncementsComponent } from './announcements/admin-announcements';
import { AdminComplaintsComponent } from './complaints/admin-complaints';
import { RaiseComplaintComponent } from './complaints/raise-complaint';
import { ScheduleListingComponent } from './schedules/schedule-listing/schedule-listing';
import { ScheduleFormComponent } from './schedules/schedule-form/schedule-form';
import { ScheduleViewComponent } from './schedules/schedule-view/schedule-view';

export const adminRoutes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: AdminDashboardComponent },
  { path: 'teachers/add', component: TeacherCreatePageComponent },
  {path : 'teachers', component: TeacherListingComponent},
  { path: 'students/add', component: StudentCreatePageComponent },
  { path: 'students', component: StudentListingComponent },
  { path: 'fees', component: AdminFeesComponent },
  { path: 'analytics', component: AdminAnalyticsComponent },
  { path: 'attendance', component: AdminAttendanceComponent },
  { path: 'schedule/create', component: ScheduleFormComponent },
  { path: 'schedule/:id/edit', component: ScheduleFormComponent },
  { path: 'schedule/:id', component: ScheduleViewComponent },
  { path: 'schedule', component: ScheduleListingComponent },
  { path: 'announcements', component: AdminAnnouncementsComponent },
  { path: 'complaints/raise', component: RaiseComplaintComponent },
  { path: 'complaints', component: AdminComplaintsComponent },
];
