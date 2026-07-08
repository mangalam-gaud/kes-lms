export interface AdminDashboardData {
  kpis: AdminKPIs;
  widgets: AdminWidgets;
}

export interface AdminKPIs {
  totalStudents: number;
  totalTeachers: number;
  totalCourses: number;
  totalSubjects: number;
  totalBatches: number;
  activeLiveClasses: number;
  totalAssignments: number;
  totalExams: number;
  averageAttendance: number;
  assignmentSubmissionRate: number;
  passPercentage: number;
  aiUsageCount: number;
}

export interface AdminWidgets {
  instituteStats: { name: string; value: number }[];
  attendanceTrends: { date: string; present: number; absent: number }[];
  examTrends: { date: string; pass: number; fail: number }[];
  assignmentTrends: { date: string; submitted: number; pending: number }[];
  recentActivities: { action: string; entity: string; user: string; date: string }[];
  upcomingEvents: { type: string; title: string; date: string }[];
  lowAttendanceAlerts: { studentName: string; percentage: number }[];
  systemStatus: { service: string; status: string }[];
  communicationTrends: { date: string; notices: number; notifications: number }[];
  aiUsageTrends: { date: string; count: number }[];
}

export interface TeacherDashboardData {
  kpis: TeacherKPIs;
  widgets: TeacherWidgets;
}

export interface TeacherKPIs {
  assignedSubjects: number;
  assignedBatches: number;
  todayClasses: number;
  upcomingClasses: number;
  averageAttendance: number;
  pendingAssignmentReviews: number;
  upcomingExams: number;
  averageStudentScore: number;
  totalResourcesUploaded: number;
  aiUsageCount: number;
}

export interface TeacherWidgets {
  todaySchedule: { title: string; time: string; batch: string }[];
  attendanceTrends: { date: string; present: number; absent: number }[];
  assignmentStats: { total: number; submitted: number; pending: number; late: number };
  examStats: { total: number; averageScore: number; passCount: number; failCount: number };
  studentPerformance: { studentName: string; averageScore: number }[];
  recentNotices: { title: string; date: string }[];
  upcomingDeadlines: { type: string; title: string; dueDate: string }[];
  resourceAnalytics: { total: number; byType: { type: string; count: number }[] };
}

export interface StudentDashboardData {
  kpis: StudentKPIs;
  widgets: StudentWidgets;
}

export interface StudentKPIs {
  attendancePercentage: number;
  assignmentsPending: number;
  assignmentsCompleted: number;
  upcomingExams: number;
  averageScore: number;
  recordedLecturesAvailable: number;
  downloadedResources: number;
  recentNotifications: number;
  aiQuestionsAsked: number;
}

export interface StudentWidgets {
  todayClasses: { title: string; time: string; subject: string }[];
  upcomingClasses: { title: string; time: string; subject: string }[];
  attendanceTrends: { date: string; status: string }[];
  assignmentDeadlines: { title: string; dueDate: string; status: string }[];
  examCalendar: { title: string; date: string; subject: string }[];
  recentNotices: { title: string; date: string }[];
  learningProgress: { subject: string; completed: number; total: number }[];
  studyAnalytics: { totalStudyHours: number; completedResources: number; quizScores: number[] };
}

export interface AttendanceAnalytics {
  overall: { present: number; absent: number; recovered: number; total: number };
  trends: { date: string; present: number; absent: number }[];
  byDepartment: { name: string; percentage: number }[];
  byBatch: { name: string; percentage: number }[];
  lowAttendance: { name: string; percentage: number }[];
}

export interface AssignmentAnalytics {
  overall: { total: number; submitted: number; pending: number; late: number; averageScore: number };
  trends: { date: string; submitted: number; pending: number }[];
  bySubject: { name: string; submissionRate: number; averageScore: number }[];
  byTeacher: { name: string; submissions: number; pendingReviews: number }[];
}

export interface ExamAnalytics {
  overall: { total: number; passCount: number; failCount: number; passPercentage: number; averageScore: number };
  trends: { date: string; pass: number; fail: number }[];
  bySubject: { name: string; passPercentage: number; averageScore: number }[];
  topPerformers: { name: string; score: number }[];
}

export interface LectureAnalytics {
  overall: { total: number; averageDuration: number; averageAttendance: number };
  trends: { date: string; count: number; attendance: number }[];
  byTeacher: { name: string; count: number; averageAttendance: number }[];
  topRecordings: { title: string; views: number }[];
}

export interface CommunicationAnalytics {
  notices: { total: number; published: number; readPercentage: number };
  notifications: { total: number; sent: number; readPercentage: number };
  trends: { date: string; notices: number; notifications: number }[];
}

export interface SystemAnalytics {
  storage: { used: number; total: number; percentage: number };
  services: { name: string; status: string; uptime: number }[];
  queueStats: { queue: string; waiting: number; active: number; failed: number }[];
  apiStats: { totalRequests: number; averageResponseTime: number; errorRate: number };
}

export interface CreateReportInput {
  name: string;
  type: string;
  format?: string;
  filters?: any;
}

export interface ScheduleReportInput {
  name: string;
  type: string;
  format?: string;
  frequency: string;
  filters?: any;
}
