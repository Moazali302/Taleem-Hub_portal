import { Routes } from '@angular/router';
import { ParentDashboardComponent } from './pages/dashboard/parent-dashboard.component';
import { RecipientAnnouncementsComponent } from '../announcements/recipient-announcements';

export const parentRoutes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: ParentDashboardComponent },
  {
    path: 'announcements',
    component: RecipientAnnouncementsComponent,
    data: { announcementTargets: ['students', 'parents'] },
  },
];
