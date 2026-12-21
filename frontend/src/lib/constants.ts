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
  { value: 'INFORMATION', label: 'Information', color: 'bg-[#1d4ed8]/10 text-[#1d4ed8] dark:bg-[#60a5fa]/15 dark:text-[#93c5fd] border border-[#1d4ed8]/25 dark:border-[#60a5fa]/30' },
  { value: 'SUCCESS', label: 'Success', color: 'bg-[#15803d]/10 text-[#15803d] dark:bg-[#4ade80]/15 dark:text-[#4ade80] border border-[#15803d]/25 dark:border-[#4ade80]/30' },
  { value: 'WARNING', label: 'Warning', color: 'bg-[#b45309]/10 text-[#b45309] dark:bg-[#fbbf24]/15 dark:text-[#fbbf24] border border-[#b45309]/25 dark:border-[#fbbf24]/30' },
  { value: 'ERROR', label: 'Error', color: 'bg-[#b0183a]/10 text-[#9f1239] dark:bg-[#fb7185]/15 dark:text-[#fda4af] border border-[#b0183a]/25 dark:border-[#fb7185]/30' },
] as const;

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
    { label: 'Notices', path: '/admin/notices', icon: 'Megaphone' },
    { label: 'Notifications', path: '/admin/notifications', icon: 'Bell' },
    { label: 'Mailer', path: '/admin/mailer', icon: 'Mail' },
    { label: 'Reports', path: '/admin/reports', icon: 'BarChart3' },
    { label: 'AI', path: '/admin/ai', icon: 'Brain' },
    { label: 'Status', path: '/admin/monitoring', icon: 'Activity' },
    { label: 'Access', path: '/admin/security', icon: 'Shield' },
    { label: 'Snapshots', path: '/admin/backups', icon: 'HardDrive' },
    { label: 'App Setup', path: '/admin/pwa', icon: 'Smartphone' },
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
    { label: 'Notices', path: '/student/notices', icon: 'Megaphone' },
    { label: 'Downloads', path: '/student/downloads', icon: 'Download' },
    { label: 'Chat', path: '/student/chat', icon: 'MessageSquare' },
    { label: 'Profile', path: '/student/profile', icon: 'User' },
  ],
} as const;
