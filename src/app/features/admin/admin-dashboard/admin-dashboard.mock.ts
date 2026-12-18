export type StatTone = 'indigo' | 'teal' | 'amber' | 'red';
export type FooterTone = 'success' | 'teal' | 'danger';

export interface DashboardStat {
  id: string;
  label: string;
  value: number;
  icon: 'students' | 'teachers' | 'announcements' | 'complaints';
  tone: StatTone;
  footerHighlight?: string;
  footerHighlightTone?: FooterTone;
  footerRest?: string;
  trend: number[];
}

export interface FeeMonth {
  label: string;
  collected: number;
  pending: number;
  collectionRate: number;
  active?: boolean;
}

export interface FeeSummaryItem {
  label: string;
  value: string;
  tone: 'navy' | 'amber' | 'red';
}

export interface FeeStatusItem {
  label: string;
  amount: number;
  tone: 'paid' | 'pending' | 'overdue';
}

export interface DashboardComplaint {
  id: number;
  title: string;
  meta: string;
  priority: 'High' | 'Medium' | 'Low';
}

export interface DashboardAnnouncement {
  id: number;
  title: string;
  meta: string;
  status: 'Active' | 'Scheduled';
}

export interface QuickAction {
  label: string;
  route: string;
  icon: string;
}

export const ADMIN_DASHBOARD_MOCK = {
  adminName: 'Danish',
  stats: [
    {
      id: 'students',
      label: 'Total Students',
      value: 842,
      icon: 'students',
      tone: 'indigo',
      footerHighlight: '▲ 2.4% this month',
      footerHighlightTone: 'success',
      footerRest: '94% present today',
      trend: [12, 14, 13, 17, 16, 20, 19, 24],
    },
    {
      id: 'teachers',
      label: 'Total Teachers',
      value: 38,
      icon: 'teachers',
      tone: 'teal',
      footerHighlight: '38 present today',
      footerHighlightTone: 'teal',
      footerRest: '2 on leave',
      trend: [14, 16, 12, 17, 13, 16, 15, 17],
    },
    {
      id: 'announcements',
      label: 'Announcements',
      value: 6,
      icon: 'announcements',
      tone: 'amber',
      footerRest: '2 posted this week',
      trend: [18, 15, 17, 12, 16, 13, 14, 17],
    },
    {
      id: 'complaints',
      label: 'Open Complaints',
      value: 4,
      icon: 'complaints',
      tone: 'red',
      footerHighlight: '1 high priority needs attention',
      footerHighlightTone: 'danger',
      trend: [10, 13, 11, 14, 12, 15, 13, 12],
    },
  ] as DashboardStat[],
  // Amounts are in millions of PKR.
  feeMonths: [
    { label: 'Jul', collected: 1.5, pending: 0.85, collectionRate: 63 },
    { label: 'Aug', collected: 1.6, pending: 0.75, collectionRate: 67 },
    { label: 'Sep', collected: 1.45, pending: 0.88, collectionRate: 62 },
    { label: 'Oct', collected: 1.67, pending: 0.7, collectionRate: 70 },
    { label: 'Nov', collected: 1.75, pending: 0.65, collectionRate: 73 },
    { label: 'Dec', collected: 1.73, pending: 0.67, collectionRate: 72, active: true },
  ] as FeeMonth[],
  feeSummary: [
    { label: 'Collected · Dec', value: 'Rs 1.73M', tone: 'navy' },
    { label: 'Pending', value: 'Rs 672K', tone: 'amber' },
    { label: 'Overdue', value: 'Rs 312K', tone: 'red' },
    { label: 'Collection rate', value: '72%', tone: 'navy' },
  ] as FeeSummaryItem[],
  feeStatusMonth: 'December',
  feeStatus: [
    { label: 'Paid', amount: 1728000, tone: 'paid' },
    { label: 'Pending', amount: 360000, tone: 'pending' },
    { label: 'Overdue', amount: 312000, tone: 'overdue' },
  ] as FeeStatusItem[],
  complaints: [
    { id: 1, title: 'Results page not loading', meta: 'Student · 6-A · 09 Dec', priority: 'High' },
    { id: 2, title: 'Timetable clash on Monday', meta: 'Teacher · 10 Dec', priority: 'Medium' },
    { id: 3, title: 'Fee voucher wrong amount', meta: 'Student · 9-B · 10 Dec', priority: 'Medium' },
  ] as DashboardComplaint[],
  announcements: [
    { id: 1, title: 'Winter break starts 24 Dec', meta: 'Posted today', status: 'Active' },
    { id: 2, title: 'Parent-teacher meeting', meta: '20 Dec · Parents', status: 'Active' },
    { id: 3, title: 'Mid-term result schedule', meta: '15 Dec · Students', status: 'Scheduled' },
  ] as DashboardAnnouncement[],
  quickActions: [
    { label: 'Collect fee', route: '/admin/fees', icon: '/svg/fees.svg' },
    { label: 'Create schedule', route: '/admin/schedules', icon: '/svg/class-schedule.svg' },
    { label: 'Add teacher', route: '/admin/teachers', icon: '/svg/users-plus.svg' },
    { label: 'Mark attendance', route: '/admin/attendance', icon: '/svg/attendence.svg' },
  ] as QuickAction[],
};
