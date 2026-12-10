import { Routes } from '@angular/router';
import { TeacherDashboardComponent } from './pages/dashboard/teacher-dashboard.component';
import { RecipientAnnouncementsComponent } from '../announcements/recipient-announcements';

export const teacherRoutes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: TeacherDashboardComponent },
  {
    path: 'announcements',
    component: RecipientAnnouncementsComponent,
    data: { announcementTargets: ['teachers'] },
  },
];
