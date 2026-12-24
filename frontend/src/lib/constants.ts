export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

export const ROLES = {
  ADMIN: 'ADMIN',
  TEACHER: 'TEACHER',
  STUDENT: 'STUDENT',
} as const;

export const ATTENDANCE_THRESHOLD = 50;
export const EXAM_PASS_PERCENTAGE = 40;
export const VIDEO_ATTENDANCE_THRESHOLD = 60;

export const NOTICE_CATEGORIES = [
  { value: 'GENERAL', label: 'General' },
  { value: 'ACADEMIC', label: 'Academic' },
  { value: 'EXAMINATION', label: 'Examination' },
  { value: 'ASSIGNMENT', label: 'Assignment' },
  { value: 'ATTENDANCE', label: 'Attendance' },
  { value: 'EVENT', label: 'Event' },
  { value: 'PLACEMENT', label: 'Placement' },
  { value: 'SYSTEM', label: 'System' },
  { value: 'EMERGENCY', label: 'Emergency' },
] as const;

export const NOTICE_STATUSES = ['DRAFT', 'PUBLISHED', 'SCHEDULED', 'EXPIRED', 'ARCHIVED'] as const;

export const NOTICE_PRIORITIES = ['LOW', 'NORMAL', 'HIGH', 'URGENT'] as const;

export const TARGET_AUDIENCES = [
  { value: 'ALL_USERS', label: 'All Users' },
  { value: 'ALL_STUDENTS', label: 'All Students' },
  { value: 'ALL_TEACHERS', label: 'All Teachers' },
  { value: 'SPECIFIC_BATCHES', label: 'Specific Batches' },
  { value: 'SPECIFIC_STUDENTS', label: 'Specific Students' },
  { value: 'SPECIFIC_TEACHERS', label: 'Specific Teachers' },
] as const;

export const NOTIFICATION_TYPES = [
  { value: 'INFORMATION', label: 'Information', color: 'bg-primary-soft text-primary-soft-foreground border border-primary/25' },
  { value: 'SUCCESS', label: 'Success', color: 'bg-pine-600/10 text-pine-700 dark:bg-pine-400/15 dark:text-pine-300 border border-pine-600/25 dark:border-pine-400/30' },
  { value: 'WARNING', label: 'Warning', color: 'bg-brass-500/15 text-brass-600 dark:bg-brass-400/15 dark:text-brass-300 border border-brass-500/25 dark:border-brass-400/30' },
  { value: 'ERROR', label: 'Error', color: 'bg-oxblood-500/10 text-oxblood-600 dark:bg-oxblood-400/15 dark:text-oxblood-300 border border-oxblood-500/25 dark:border-oxblood-400/30' },
] as const;

export const PROFILE_PATHS = {
  ADMIN: '/admin/profile',
  TEACHER: '/teacher/my-profile',
  STUDENT: '/student/profile',
} as const;

export const NAV_ITEMS = {
  ADMIN: [
    { label: 'Dashboard', path: '/admin/dashboard', icon: 'LayoutDashboard' },
    { label: 'Institute', path: '/admin/institute', icon: 'Building2' },
    { label: 'Academic', path: '/admin/academic', icon: 'GraduationCap' },
    { label: 'Students', path: '/admin/students', icon: 'Users' },
    { label: 'Teachers', path: '/admin/teachers', icon: 'ChalkboardTeacher' },
    { label: 'Batches', path: '/admin/batches', icon: 'Layers' },
    { label: 'Timetable', path: '/admin/timetable', icon: 'Calendar' },
    { label: 'Lectures', path: '/admin/lectures', icon: 'Video' },
    { label: 'Attendance', path: '/admin/attendance', icon: 'ClipboardCheck' },
    { label: 'Assignments', path: '/admin/assignments', icon: 'FileText' },
    { label: 'Examinations', path: '/admin/exams', icon: 'ScrollText' },
    { label: 'Certificates', path: '/admin/certificates', icon: 'Award' },
    { label: 'Notices', path: '/admin/notices', icon: 'Megaphone' },
    { label: 'Notifications', path: '/admin/notifications', icon: 'Bell' },
    { label: 'Mailer', path: '/admin/mailer', icon: 'Mail' },
    { label: 'Reports', path: '/admin/reports', icon: 'BarChart3' },
    { label: 'AI', path: '/admin/ai', icon: 'Brain' },
    { label: 'Status', path: '/admin/monitoring', icon: 'Activity' },
    { label: 'Access', path: '/admin/security', icon: 'Shield' },
    { label: 'Snapshots', path: '/admin/backups', icon: 'HardDrive' },
    { label: 'App Setup', path: '/admin/pwa', icon: 'Smartphone' },
    { label: 'Profile', path: '/admin/profile', icon: 'User' },
  ],
  TEACHER: [
    { label: 'Dashboard', path: '/teacher/dashboard', icon: 'LayoutDashboard' },
    { label: 'Students', path: '/teacher/students', icon: 'Users' },
    { label: 'Batches', path: '/teacher/batches', icon: 'Layers' },
    { label: 'Subjects', path: '/teacher/subjects', icon: 'BookOpen' },
    { label: 'Timetable', path: '/teacher/timetable', icon: 'Calendar' },
    { label: 'Live Classes', path: '/teacher/live', icon: 'Video' },
    { label: 'Recordings', path: '/teacher/recordings', icon: 'Camera' },
    { label: 'Attendance', path: '/teacher/attendance', icon: 'ClipboardCheck' },
    { label: 'Assignments', path: '/teacher/assignments', icon: 'FileText' },
    { label: 'Examinations', path: '/teacher/exams', icon: 'ScrollText' },
    { label: 'Certificates', path: '/teacher/certificates', icon: 'Award' },
    { label: 'Notices', path: '/teacher/notices', icon: 'Megaphone' },
    { label: 'Resources', path: '/teacher/resources', icon: 'FolderOpen' },
    { label: 'Knowledge', path: '/teacher/knowledge', icon: 'Brain' },
    { label: 'Chat', path: '/teacher/chat', icon: 'MessageSquare' },
    { label: 'Reports', path: '/teacher/reports', icon: 'BarChart3' },
  ],
  STUDENT: [
    { label: 'Dashboard', path: '/student/dashboard', icon: 'LayoutDashboard' },
    { label: 'Timetable', path: '/student/timetable', icon: 'Calendar' },
    { label: 'Live Classes', path: '/student/live', icon: 'Video' },
    { label: 'Recordings', path: '/student/recordings', icon: 'Camera' },
    { label: 'Attendance', path: '/student/attendance', icon: 'ClipboardCheck' },
    { label: 'Assignments', path: '/student/assignments', icon: 'FileText' },
    { label: 'Examinations', path: '/student/exams', icon: 'ScrollText' },
    { label: 'Results', path: '/student/results', icon: 'Award' },
    { label: 'Certificates', path: '/student/certificates', icon: 'Award' },
    { label: 'Notices', path: '/student/notices', icon: 'Megaphone' },
    { label: 'Downloads', path: '/student/downloads', icon: 'Download' },
    { label: 'Chat', path: '/student/chat', icon: 'MessageSquare' },
    { label: 'Profile', path: '/student/profile', icon: 'User' },
  ],
} as const;
