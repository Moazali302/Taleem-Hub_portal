export type ComplaintPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type ComplaintStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
export type ComplaintSortBy = 'created_at' | 'updated_at' | 'status' | 'priority';
export type ComplaintSortOrder = 'ASC' | 'DESC';
export type ComplaintCategory =
  | 'BUG_TECHNICAL'
  | 'BILLING_SUBSCRIPTION'
  | 'ACCOUNT_ACCESS'
  | 'DATA_ISSUE'
  | 'FEATURE_REQUEST'
  | 'OTHER';
export type ComplaintModule =
  | 'DASHBOARD'
  | 'STUDENTS'
  | 'TEACHERS'
  | 'CLASSES_SECTIONS'
  | 'ATTENDANCE'
  | 'FEES'
  | 'EXAMS_RESULTS'
  | 'TIMETABLE'
  | 'ANNOUNCEMENTS'
  | 'SETTINGS'
  | 'OTHER';

export interface ComplaintPerson {
  id: number;
  name: string;
  role?: string;
}

export interface ComplaintAttachment {
  id?: string;
  fileName: string;
  mimeType?: string;
  size?: number;
  downloadUrl: string;
}

export interface Complaint {
  id: string;
  complaintNo: string;
  school?: { id: number; name: string } | null;
  schoolName?: string | null;
  subject: string;
  description: string;
  category?: ComplaintCategory | string;
  module?: ComplaintModule | string;
  stepsToReproduce?: string | null;
  attachments?: ComplaintAttachment[];
  adminName?: string | null;
  raisedBy?: ComplaintPerson | null;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  remarks: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ComplaintPage {
  items: Complaint[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ComplaintListQuery {
  page: number;
  limit: number;
  search?: string;
  priority?: ComplaintPriority;
  status?: ComplaintStatus;
  sortBy: ComplaintSortBy;
  sortOrder: ComplaintSortOrder;
}

export interface UpdateComplaintPayload {
  status?: ComplaintStatus;
  remarks?: string;
}

export interface CreateComplaintPayload {
  subject: string;
  description: string;
  category: ComplaintCategory;
  module: ComplaintModule;
  priority: ComplaintPriority;
  stepsToReproduce?: string;
  attachments?: File[];
}

export const COMPLAINT_CATEGORY_OPTIONS: { value: ComplaintCategory; label: string }[] = [
  { value: 'BUG_TECHNICAL', label: 'Bug / Technical' },
  { value: 'BILLING_SUBSCRIPTION', label: 'Billing / Subscription' },
  { value: 'ACCOUNT_ACCESS', label: 'Account Access' },
  { value: 'DATA_ISSUE', label: 'Data Issue' },
  { value: 'FEATURE_REQUEST', label: 'Feature Request' },
  { value: 'OTHER', label: 'Other' },
];

export const COMPLAINT_MODULE_OPTIONS: { value: ComplaintModule; label: string }[] = [
  { value: 'DASHBOARD', label: 'Dashboard' },
  { value: 'STUDENTS', label: 'Students' },
  { value: 'TEACHERS', label: 'Teachers' },
  { value: 'CLASSES_SECTIONS', label: 'Classes / Sections' },
  { value: 'ATTENDANCE', label: 'Attendance' },
  { value: 'FEES', label: 'Fees' },
  { value: 'EXAMS_RESULTS', label: 'Exams / Results' },
  { value: 'TIMETABLE', label: 'Timetable' },
  { value: 'ANNOUNCEMENTS', label: 'Announcements' },
  { value: 'SETTINGS', label: 'Settings' },
  { value: 'OTHER', label: 'Other' },
];

export const COMPLAINT_PRIORITY_OPTIONS: { value: ComplaintPriority; label: string }[] = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
  { value: 'CRITICAL', label: 'Critical' },
];

export const COMPLAINT_STATUS_OPTIONS: { value: ComplaintStatus; label: string }[] = [
  { value: 'OPEN', label: 'Open' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'RESOLVED', label: 'Resolved' },
  { value: 'CLOSED', label: 'Closed' },
];

export const COMPLAINT_STATUS_LABELS: Record<ComplaintStatus, string> = {
  OPEN: 'Open',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
};
