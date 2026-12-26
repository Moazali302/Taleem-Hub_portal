export const API = {
  AUTH: {
    REGISTER: '/auth/register',
    LOGIN: '/auth/AuthenticateUser',
    VERIFY_OTP: '/auth/VerifyLoginOtp',
    VERIFY_RESET_OTP: '/auth/VerifyPasswordResetOtp',
    RESEND_OTP: '/auth/ResendLoginOtp',
    FORGOT_PASSWORD: '/auth/RequestPasswordReset',
    RESET_PASSWORD: '/auth/ResetPassword',
    PROFILE: '/auth/GetAuthProfile',
    LOGOUT: '/auth/LogoutUser',
    REFRESH_TOKEN: '/auth/RefreshAuthToken'
  },
  STUDENTS: {
    LIST: '/students/GetAllStudents',
    CREATE: '/students/CreateStudent',
    STATUS_OPTIONS: '/students/GetStudentStatusOptions',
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
  UPDATE: (id: number) => `/teachers/UpdateTeacher/${id}`,
  DELETE: (id: string) => `/teachers/DeleteTeacher/${id}`
},
  CLASSES: {
    LIST: '/classes/GetAllClasses',
    CREATE: '/classes/CreateClass',
    GET: (id: string) => `/classes/${id}`,
    UPDATE: (id: string) => `/classes/${id}`,
    DELETE: (id: string) => `/classes/${id}`,
    STUDENTS: (id: string) => `/classes/${id}/students`
  },
  FEES: {
    SUMMARY: '/fees/GetFeeSummary',
    LIST: '/fees/GetAllFees',
    PAYMENTS: (id: string) => `/fees/CreateFeePayment/${encodeURIComponent(id)}`,
    PAYMENT_HISTORY: (id: string) => `/fees/GetFeePaymentHistory/${encodeURIComponent(id)}`,
    GENERATE_VOUCHERS: '/fees/GenerateFeeVouchers',
    STUDENT: (id: string) => `/fees/student/${id}`,
    CHALLAN: (id: string) => `/fees/${id}/challan`,
    OVERDUE: '/fees/overdue'
  },
  ATTENDANCE: {
    MARK_STUDENT: '/attendance/CreateStudentAttendance',
    CLASS: (id: string) => `/attendance/GetStudentAttendanceByClass/${id}`,
    MONTHLY: (id: string) => `/attendance/GetMonthlyStudentAttendance/${id}`,
    TEACHER: '/attendance/GetTeacherAttendance',
    ALL_TEACHERS: '/attendance/GetAllTeacherAttendance'
  },
  STUDENT_ATTENDANCE: {
    REGISTERS: '/student-attendance/GetAttendanceRegisters',
    REGISTER: '/student-attendance/GetAttendanceRegister',
    SUBMIT: '/student-attendance/SubmitAttendanceRegister'
  },
  EXAMS: {
    LIST: '/exams/GetAllExams',
    CREATE: '/exams/CreateExam',
    UPDATE: (id: string) => `/exams/UpdateExam/${id}`,
    DELETE: (id: string) => `/exams/DeleteExam/${id}`
  },
  RESULTS: {
    CLASS: (id: string) => `/results/GetResultsByClass/${id}`,
    CREATE: '/results/CreateResult',
    STUDENT: (id: string) => `/results/GetStudentResults/${id}`,
    PDF: (id: string) => `/results/GetStudentResultPdf/${id}`,
    LOCK: (id: string) => `/results/LockExamResults/${id}`,
    UNLOCK: (id: string) => `/results/UnlockExamResults/${id}`
  },
  SCHEDULES: {
    LIST: '/schedules',
    CREATE: '/schedules',
    GET: (id: string) => `/schedules/${encodeURIComponent(id)}`,
    UPDATE: (id: string) => `/schedules/${encodeURIComponent(id)}`
  },
  COMPLAINTS: {
    LIST: '/complaints/GetAllAdminComplaints',
    CREATE: '/complaints/CreateAdminComplaint',
    GET: (id: string) => `/complaints/GetAdminComplaint/${id}`,
    STATUS: (id: string) => `/complaints/${id}/status`
  },
  LEAVES: {
    LIST: '/leaves/GetAllLeaveRequests',
    CREATE: '/leaves/CreateLeaveRequest',
    APPROVE: (id: string) => `/leaves/ApproveLeaveRequest/${id}`,
    REJECT: (id: string) => `/leaves/RejectLeaveRequest/${id}`,
    MY: '/leaves/GetMyLeaveRequests'
  },
  ANNOUNCEMENTS: {
    LIST: '/announcements/GetSchoolAnnouncements',
    CREATE: '/school/announcements/CreateSchoolAnnouncement',
    UPDATE: (id: string) => `/announcements/${id}`,
    DELETE: (id: string) => `/announcements/${id}`
  },
  SCHOOL: {
    ANNOUNCEMENTS: '/school/announcements/GetAllSchoolAnnouncements',
    CREATE_ANNOUNCEMENT: '/school/announcements/CreateSchoolAnnouncement',
    ANNOUNCEMENT_OPTIONS: '/school/announcements/GetSchoolAnnouncementOptions',
  },
  ADMIN: {
    DASHBOARD: '/admin/dashboard',
    TEACHERS: '/admin/teachers',
    TEACHER: (id: string) => `/admin/teachers/${id}`,
  },
  SUPER_ADMIN: {
    DASHBOARD: '/SuperAdmin/GetSuperAdminDashboardData',
    CREATE_SCHOOL: '/schools/CreateSuperAdminSchool',
    LIST_SCHOOLS: '/schools/GetAllSuperAdminSchools',
    SCHOOLS: '/SuperAdmin/GetAllSchools',
    SCHOOL_OPTIONS: '/schools/GetSuperAdminSchoolStatuses',
    SCHOOL_DETAIL: (id: string) => `/schools/GetSuperAdminSchoolDetail?id=${encodeURIComponent(id)}`,
    SCHOOL_FOR_EDIT: (id: string) => `/schools/GetSuperAdminSchoolForEdit?id=${encodeURIComponent(id)}`,
    SCHOOL: (id: string) => `/schools/UpdateSuperAdminSchool/${encodeURIComponent(id)}`,
    BLOCK: (id: string) => `/SuperAdmin/BlockSuperAdminSchool/${encodeURIComponent(id)}`,
    UNBLOCK: (id: string) => `/SuperAdmin/UnblockSuperAdminSchool/${encodeURIComponent(id)}`,
    REVENUE: '/SuperAdmin/finance/summary',
    REVENUE_ANALYTICS: '/SuperAdmin/GetSuperAdminRevenueAnalytics',
    AUDIT_LOGS: '/SuperAdmin/GetSuperAdminAuditLogs',
    SUBSCRIPTIONS: '/super-admin/subscriptions',
    ANALYTICS: '/SuperAdmin/GetSuperAdminAnalyticsDashboard',
    ANNOUNCEMENTS: '/super-admin/announcements/GetAllSuperAdminAnnouncements',
    CREATE_ANNOUNCEMENT: '/super-admin/announcements/CreateSuperAdminAnnouncement',
    ANNOUNCEMENT_AUDIENCES: '/super-admin/announcements/GetSuperAdminAnnouncementAudiences',
    ANNOUNCEMENT: (id: string) =>
      `/super-admin/announcements/GetSuperAdminAnnouncement/${encodeURIComponent(id)}`,
    COMPLAINTS: '/SuperAdmin/GetAllSuperAdminComplaints',
    COMPLAINT: (id: string) => `/SuperAdmin/GetSuperAdminComplaint/${encodeURIComponent(id)}`,
    UPDATE_COMPLAINT: (id: string) =>
      `/SuperAdmin/UpdateSuperAdminComplaint/${encodeURIComponent(id)}`,
    ASSIGN_PACKAGE: (id: string) =>
      `/SuperAdmin/UpdateSuperAdminSchoolPackage/${encodeURIComponent(id)}`,
    GET_ALL_PACKAGES: '/SuperAdmin/GetAllPackages',
    UPDATE_PACKAGE: '/SuperAdmin/UpdateSuperAdminSchoolPackage',
    DEMO_REQUESTS: '/demo-requests/GetAllDemoRequests',
    DEMO_REQUEST_STATUS: (id: string) =>
      `/demo-requests/UpdateDemoRequestStatus/${encodeURIComponent(id)}`
  }
};