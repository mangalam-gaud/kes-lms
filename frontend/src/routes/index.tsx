import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import ErrorLayout from '../layouts/ErrorLayout';
import LandingPage from '../pages/public/LandingPage';
import PageLoader from '../components/common/PageLoader';

const AuthLayout = lazy(() => import('../layouts/AuthLayout'));
const AdminLayout = lazy(() => import('../layouts/AdminLayout'));
const TeacherLayout = lazy(() => import('../layouts/TeacherLayout'));
const StudentLayout = lazy(() => import('../layouts/StudentLayout'));
const LoginPage = lazy(() => import('../features/auth/pages/LoginPage'));
const SignupPage = lazy(() => import('../features/auth/pages/SignupPage'));
const ForgotPasswordPage = lazy(() => import('../features/auth/pages/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('../features/auth/pages/ResetPasswordPage'));
const VerifyEmailPage = lazy(() => import('../features/auth/pages/VerifyEmailPage'));

const LazyLoad = (Component: React.LazyExoticComponent<React.ComponentType<any>>) => (
  <Suspense fallback={<PageLoader />}>
    <Component />
  </Suspense>
);

const AdminDashboard = lazy(() => import('../pages/admin/AdminDashboard'));
const InstitutePage = lazy(() => import('../pages/admin/InstitutePage'));
const AcademicPage = lazy(() => import('../pages/admin/AcademicPage'));
const StudentsPage = lazy(() => import('../pages/admin/StudentsPage'));
const TeachersPage = lazy(() => import('../pages/admin/TeachersPage'));
const BatchesPage = lazy(() => import('../pages/admin/BatchesPage'));
const TimetablePage = lazy(() => import('../pages/admin/TimetablePage'));
const HolidaysPage = lazy(() => import('../pages/admin/HolidaysPage'));
const LecturesPage = lazy(() => import('../pages/admin/LecturesPage'));
const LectureCalendarPage = lazy(() => import('../pages/admin/LectureCalendarPage'));
const LectureAnalyticsPage = lazy(() => import('../pages/admin/LectureAnalyticsPage'));
const LiveClassesPage = lazy(() => import('../pages/admin/LiveClassesPage'));
const RecordingsPage = lazy(() => import('../pages/admin/RecordingsPage'));
const ResourcesPage = lazy(() => import('../pages/admin/ResourcesPage'));
const AttendancePage = lazy(() => import('../pages/admin/AttendancePage'));
const AssignmentsPage = lazy(() => import('../pages/admin/AssignmentsPage'));
const ExamsPage = lazy(() => import('../pages/admin/ExamsPage'));
const NoticesPage = lazy(() => import('../pages/admin/NoticesPage'));
const NotificationsPage = lazy(() => import('../pages/admin/NotificationsPage'));
const MailerPage = lazy(() => import('../pages/admin/MailerPage'));
const ReportsPage = lazy(() => import('../pages/admin/ReportsPage'));
const AIPage = lazy(() => import('../pages/admin/AIPage'));
const MonitoringPage = lazy(() => import('../pages/admin/MonitoringPage'));
const SecurityPage = lazy(() => import('../pages/admin/SecurityPage'));
const LogsPage = lazy(() => import('../pages/admin/LogsPage'));
const BackupsPage = lazy(() => import('../pages/admin/BackupsPage'));
const PWAPage = lazy(() => import('../pages/admin/PWAPage'));
const SystemHealthPage = lazy(() => import('../pages/admin/SystemHealthPage'));
const StorageManagementPage = lazy(() => import('../pages/admin/StorageManagementPage'));
const EnvironmentInfoPage = lazy(() => import('../pages/admin/EnvironmentInfoPage'));
const AdminProfile = lazy(() => import('../pages/admin/ProfilePage'));

const TeacherDashboard = lazy(() => import('../pages/teacher/TeacherDashboard'));
const TeacherStudents = lazy(() => import('../pages/teacher/StudentsPage'));
const TeacherBatches = lazy(() => import('../pages/teacher/BatchesPage'));
const TeacherSubjects = lazy(() => import('../pages/teacher/SubjectsPage'));
const TeacherTimetable = lazy(() => import('../pages/teacher/TimetablePage'));
const TeacherLive = lazy(() => import('../pages/teacher/LiveClassesPage'));
const TeacherRecordings = lazy(() => import('../pages/teacher/RecordingsPage'));
const TeacherAttendance = lazy(() => import('../pages/teacher/AttendancePage'));
const TeacherAssignments = lazy(() => import('../pages/teacher/AssignmentsPage'));
const TeacherExams = lazy(() => import('../pages/teacher/ExamsPage'));
const TeacherNotices = lazy(() => import('../pages/teacher/NoticesPage'));
const TeacherResources = lazy(() => import('../pages/teacher/ResourcesPage'));
const TeacherKnowledge = lazy(() => import('../pages/teacher/KnowledgePage'));
const TeacherChat = lazy(() => import('../pages/teacher/ChatPage'));
const TeacherReports = lazy(() => import('../pages/teacher/ReportsPage'));
const TeacherMyProfile = lazy(() => import('../pages/teacher/MyProfile'));
const TeacherAssignedSubjects = lazy(() => import('../pages/teacher/AssignedSubjects'));
const TeacherAssignedBatches = lazy(() => import('../pages/teacher/AssignedBatches'));
const TeacherAvailability = lazy(() => import('../pages/teacher/AvailabilityPage'));
const TeacherWorkload = lazy(() => import('../pages/teacher/Workload'));
const TeacherSettings = lazy(() => import('../pages/teacher/SettingsPage'));

const StudentDashboard = lazy(() => import('../pages/student/StudentDashboard'));
const StudentTimetable = lazy(() => import('../pages/student/TimetablePage'));
const StudentLive = lazy(() => import('../pages/student/LiveClassesPage'));
const StudentRecordings = lazy(() => import('../pages/student/RecordingsPage'));
const StudentAttendance = lazy(() => import('../pages/student/AttendancePage'));
const StudentAssignments = lazy(() => import('../pages/student/AssignmentsPage'));
const StudentExams = lazy(() => import('../pages/student/ExamsPage'));
const StudentExamAttempt = lazy(() => import('../pages/student/ExamAttemptPage'));
const StudentResults = lazy(() => import('../pages/student/ResultsPage'));
const StudentNotices = lazy(() => import('../pages/student/NoticesPage'));
const StudentDownloads = lazy(() => import('../pages/student/DownloadsPage'));
const StudentChat = lazy(() => import('../pages/student/ChatPage'));
const StudentProfile = lazy(() => import('../pages/student/ProfilePage'));
const StudentSettings = lazy(() => import('../pages/student/SettingsPage'));
const ClassroomPage = lazy(() => import('../pages/shared/ClassroomPage'));
const VerificationPage = lazy(() => import('../pages/public/VerificationPage'));
const CertificatesPage = lazy(() => import('../pages/shared/CertificatesPage'));

export const router = createBrowserRouter([
  {
    path: '/',
    element: <LandingPage />,
    errorElement: <ErrorLayout />,
  },
  {
    path: '/verify',
    element: LazyLoad(VerificationPage),
    errorElement: <ErrorLayout />,
  },
  {
    path: '/verify/:credentialId',
    element: LazyLoad(VerificationPage),
    errorElement: <ErrorLayout />,
  },
  {
    element: LazyLoad(AuthLayout),
    errorElement: <ErrorLayout />,
    children: [
      { path: 'login', element: LazyLoad(LoginPage) },
      { path: 'signup', element: LazyLoad(SignupPage) },
      { path: 'forgot-password', element: LazyLoad(ForgotPasswordPage) },
      { path: 'reset-password', element: LazyLoad(ResetPasswordPage) },
      { path: 'verify-email', element: LazyLoad(VerifyEmailPage) },
    ],
  },
  {
    path: '/admin',
    element: LazyLoad(AdminLayout),
    errorElement: <ErrorLayout />,
    children: [
      { index: true, element: <Navigate to="/admin/dashboard" replace /> },
      { path: 'dashboard', element: LazyLoad(AdminDashboard) },
      { path: 'institute', element: LazyLoad(InstitutePage) },
      { path: 'academic', element: LazyLoad(AcademicPage) },
      { path: 'students', element: LazyLoad(StudentsPage) },
      { path: 'teachers', element: LazyLoad(TeachersPage) },
      { path: 'batches', element: LazyLoad(BatchesPage) },
      { path: 'timetable', element: LazyLoad(TimetablePage) },
      { path: 'holidays', element: LazyLoad(HolidaysPage) },
      { path: 'lectures', element: LazyLoad(LecturesPage) },
      { path: 'lectures/calendar', element: LazyLoad(LectureCalendarPage) },
      { path: 'lectures/analytics', element: LazyLoad(LectureAnalyticsPage) },
      { path: 'live-classes', element: LazyLoad(LiveClassesPage) },
      { path: 'recordings', element: LazyLoad(RecordingsPage) },
      { path: 'resources', element: LazyLoad(ResourcesPage) },
      { path: 'attendance', element: LazyLoad(AttendancePage) },
      { path: 'assignments', element: LazyLoad(AssignmentsPage) },
      { path: 'exams', element: LazyLoad(ExamsPage) },
      { path: 'certificates', element: LazyLoad(CertificatesPage) },
      { path: 'notices', element: LazyLoad(NoticesPage) },
      { path: 'notifications', element: LazyLoad(NotificationsPage) },
      { path: 'mailer', element: LazyLoad(MailerPage) },
      { path: 'reports', element: LazyLoad(ReportsPage) },
      { path: 'ai', element: LazyLoad(AIPage) },
      { path: 'monitoring', element: LazyLoad(MonitoringPage) },
      { path: 'security', element: LazyLoad(SecurityPage) },
      { path: 'logs', element: LazyLoad(LogsPage) },
      { path: 'backups', element: LazyLoad(BackupsPage) },
      { path: 'pwa', element: LazyLoad(PWAPage) },
      { path: 'system-health', element: LazyLoad(SystemHealthPage) },
      { path: 'storage', element: LazyLoad(StorageManagementPage) },
      { path: 'environment', element: LazyLoad(EnvironmentInfoPage) },
      { path: 'profile', element: LazyLoad(AdminProfile) },
    ],
  },
  {
    path: '/teacher',
    element: LazyLoad(TeacherLayout),
    errorElement: <ErrorLayout />,
    children: [
      { index: true, element: <Navigate to="/teacher/dashboard" replace /> },
      { path: 'dashboard', element: LazyLoad(TeacherDashboard) },
      { path: 'students', element: LazyLoad(TeacherStudents) },
      { path: 'batches', element: LazyLoad(TeacherBatches) },
      { path: 'subjects', element: LazyLoad(TeacherSubjects) },
      { path: 'timetable', element: LazyLoad(TeacherTimetable) },
      { path: 'live', element: LazyLoad(TeacherLive) },
      { path: 'recordings', element: LazyLoad(TeacherRecordings) },
      { path: 'attendance', element: LazyLoad(TeacherAttendance) },
      { path: 'assignments', element: LazyLoad(TeacherAssignments) },
      { path: 'exams', element: LazyLoad(TeacherExams) },
      { path: 'certificates', element: LazyLoad(CertificatesPage) },
      { path: 'notices', element: LazyLoad(TeacherNotices) },
      { path: 'resources', element: LazyLoad(TeacherResources) },
      { path: 'knowledge', element: LazyLoad(TeacherKnowledge) },
      { path: 'chat', element: LazyLoad(TeacherChat) },
      { path: 'reports', element: LazyLoad(TeacherReports) },
      { path: 'my-profile', element: LazyLoad(TeacherMyProfile) },
      { path: 'my-subjects', element: LazyLoad(TeacherAssignedSubjects) },
      { path: 'my-batches', element: LazyLoad(TeacherAssignedBatches) },
      { path: 'availability', element: LazyLoad(TeacherAvailability) },
      { path: 'workload', element: LazyLoad(TeacherWorkload) },
      { path: 'settings', element: LazyLoad(TeacherSettings) },
    ],
  },
  {
    path: '/student',
    element: LazyLoad(StudentLayout),
    errorElement: <ErrorLayout />,
    children: [
      { index: true, element: <Navigate to="/student/dashboard" replace /> },
      { path: 'dashboard', element: LazyLoad(StudentDashboard) },
      { path: 'timetable', element: LazyLoad(StudentTimetable) },
      { path: 'live', element: LazyLoad(StudentLive) },
      { path: 'recordings', element: LazyLoad(StudentRecordings) },
      { path: 'attendance', element: LazyLoad(StudentAttendance) },
      { path: 'assignments', element: LazyLoad(StudentAssignments) },
      { path: 'exams', element: LazyLoad(StudentExams) },
      { path: 'exams/attempt/:id', element: LazyLoad(StudentExamAttempt) },
      { path: 'results', element: LazyLoad(StudentResults) },
      { path: 'certificates', element: LazyLoad(CertificatesPage) },
      { path: 'notices', element: LazyLoad(StudentNotices) },
      { path: 'downloads', element: LazyLoad(StudentDownloads) },
      { path: 'chat', element: LazyLoad(StudentChat) },
      { path: 'profile', element: LazyLoad(StudentProfile) },
      { path: 'settings', element: LazyLoad(StudentSettings) },
    ],
  },
  {
    path: '/admin/live-classes/:id',
    element: (
      <Suspense fallback={<PageLoader />}>
        <ClassroomPage role="ADMIN" />
      </Suspense>
    ),
    errorElement: <ErrorLayout />,
  },
  {
    path: '/teacher/live/:id',
    element: (
      <Suspense fallback={<PageLoader />}>
        <ClassroomPage role="TEACHER" />
      </Suspense>
    ),
    errorElement: <ErrorLayout />,
  },
  {
    path: '/student/live/:id',
    element: (
      <Suspense fallback={<PageLoader />}>
        <ClassroomPage role="STUDENT" />
      </Suspense>
    ),
    errorElement: <ErrorLayout />,
  },
]);
