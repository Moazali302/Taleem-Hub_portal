import { Routes } from '@angular/router';
import { TeacherDashboardComponent } from './pages/dashboard/teacher-dashboard.component';
import { TeacherClassesComponent } from './pages/classes/teacher-classes.component';
import { TeacherAttendanceComponent } from './pages/attendance/teacher-attendance.component';
import { RecipientAnnouncementsComponent } from '../announcements/recipient-announcements';

export const teacherRoutes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: TeacherDashboardComponent },
  { path: 'classes', component: TeacherClassesComponent },
  { path: 'attendance', component: TeacherAttendanceComponent },
  {
    path: 'announcements',
    component: RecipientAnnouncementsComponent,
    data: { announcementTargets: ['teachers'] },
  },
  // Sidebar pages not built yet land on the dashboard instead of the app-wide login redirect.
  { path: '**', redirectTo: 'dashboard' },
];
