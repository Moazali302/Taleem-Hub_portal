export const API = {
  AUTH: {
    REGISTER: '/auth/register',
    LOGIN: '/auth/login',
    VERIFY_OTP: '/auth/verify-otp',
    VERIFY_RESET_OTP: '/auth/verify-reset-otp',
   RESEND_OTP: '/auth/resend-otp',
    FORGOT_PASSWORD: '/auth/forgot-password',
    RESET_PASSWORD: '/auth/reset-password',
    PROFILE: '/auth/profile',
    LOGOUT: '/auth/logout',
    REFRESH_TOKEN: '/auth/refresh-token'
  },
  STUDENTS: {
    LIST: '/students',
    CREATE: '/students',
    STATUS_OPTIONS: '/students/status-options',
    GET: (id: string) => `/students/${id}`,
    UPDATE: (id: string) => `/students/${id}`,
    DELETE: (id: string) => `/students/${id}`,
    RESTORE: (id: string) => `/students/restore/${id}`,
    FEE_HISTORY: (id: string) => `/students/${id}/fee-history`,
    ATTENDANCE: (id: string) => `/students/${id}/attendance`
  },
   TEACHERS: {
  LIST: '/teachers/GetAllTeachers',
  CREATE: '/teachers/CreateTeacher',
  UPDATE: (id: number) => `/teachers/UpdateTeacher${id}`,
  DELETE: (id: string) => `/teachers/DeleteTeacher${id}`
},
  CLASSES: {
    LIST: '/classes',
    CREATE: '/classes',
    GET: (id: string) => `/classes/${id}`,
    UPDATE: (id: string) => `/classes/${id}`,
    DELETE: (id: string) => `/classes/${id}`,
    STUDENTS: (id: string) => `/classes/${id}/students`
  },
  FEES: {
    SUMMARY: '/fees/summary',
    LIST: '/fees',
    PAYMENTS: (id: string) => `/fees/${encodeURIComponent(id)}/payments`,
    GENERATE_VOUCHERS: '/fees/vouchers/generate',
    STUDENT: (id: string) => `/fees/student/${id}`,
    CHALLAN: (id: string) => `/fees/${id}/challan`,
    OVERDUE: '/fees/overdue'
  },
  ATTENDANCE: {
    MARK_STUDENT: '/attendance/student',
    CLASS: (id: string) => `/attendance/student/class/${id}`,
    MONTHLY: (id: string) => `/attendance/student/${id}/monthly`,
    TEACHER: '/attendance/teacher',
    ALL_TEACHERS: '/attendance/teacher/all'
  },
  EXAMS: {
    LIST: '/exams',
    CREATE: '/exams',
    UPDATE: (id: string) => `/exams/${id}`,
    DELETE: (id: string) => `/exams/${id}`
  },
  RESULTS: {
    CLASS: (id: string) => `/results/class/${id}`,
    CREATE: '/results',
    STUDENT: (id: string) => `/results/student/${id}`,
    PDF: (id: string) => `/results/student/${id}/pdf`,
    LOCK: (id: string) => `/results/lock/${id}`,
    UNLOCK: (id: string) => `/results/unlock/${id}`
  },
  COMPLAINTS: {
    LIST: '/complaints',
    CREATE: '/complaints',
    GET: (id: string) => `/complaints/${id}`,
    STATUS: (id: string) => `/complaints/${id}/status`
  },
  LEAVES: {
    LIST: '/leaves',
    CREATE: '/leaves',
    APPROVE: (id: string) => `/leaves/${id}/approve`,
    REJECT: (id: string) => `/leaves/${id}/reject`,
    MY: '/leaves/my'
  },
  ANNOUNCEMENTS: {
    LIST: '/announcements',
    CREATE: '/announcements',
    UPDATE: (id: string) => `/announcements/${id}`,
    DELETE: (id: string) => `/announcements/${id}`
  },
  SCHOOL: {
    ANNOUNCEMENTS: '/school/announcements',
    ANNOUNCEMENT_OPTIONS: '/school/announcements/options',
  },
  ADMIN: {
    DASHBOARD: '/admin/dashboard',
    TEACHERS: '/admin/teachers',
    TEACHER: (id: string) => `/admin/teachers/${id}`,
  },
  SUPER_ADMIN: {
    DASHBOARD: '/super-admin/dashboard',
    CREATE_SCHOOL: '/schools/create-school',
     LIST_SCHOOLS: '/schools', 
    SCHOOLS: '/super-admin/GetAllSchools',
    SCHOOL_OPTIONS: '/schools/GetAllStatuses',
    SCHOOL_DETAIL: (id: string) => `/schools/GetSchoolDetail?id=${encodeURIComponent(id)}`,
    SCHOOL_FOR_EDIT: (id: string) => `/schools/GetSchoolForEdit?id=${encodeURIComponent(id)}`,
    SCHOOL: (id: string) => `/schools/update-school?id=${encodeURIComponent(id)}`,
    BLOCK: (id: string) => `/super-admin/schools/${id}/block`,
    UNBLOCK: (id: string) => `/super-admin/schools/${id}/unblock`,
    REVENUE: '/super-admin/revenue',
    REVENUE_ANALYTICS: '/super-admin/revenue/analytics',
    AUDIT_LOGS: '/super-admin/audit-logs',
    SUBSCRIPTIONS: '/super-admin/subscriptions',
    ANALYTICS: '/super-admin/analytics/dashboard',
    ANNOUNCEMENTS: '/super-admin/announcements',
    ANNOUNCEMENT_AUDIENCES: '/super-admin/announcements/audiences',
    ANNOUNCEMENT: (id: string) => `/super-admin/announcements/${id}`,
    COMPLAINTS: '/super-admin/complaints',
    COMPLAINT: (id: string) => `/super-admin/complaints/${encodeURIComponent(id)}`,
    ASSIGN_PACKAGE: (id: string) => `/super-admin/schools/${id}/package`,
    GET_ALL_PACKAGES: '/super-admin/GetAllPackages',
    UPDATE_PACKAGE: '/super-admin/updatePackage',
    DEMO_REQUESTS: '/super-admin/demo-request',
    DEMO_REQUEST_STATUS:(id:string)=>'/super-admin/demo-request/${id}'
  }
};