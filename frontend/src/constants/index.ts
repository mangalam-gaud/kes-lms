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
  { value: 'ACADEMIC', label: 'Academic Notices' },
  { value: 'EXAM', label: 'Exam Notices' },
  { value: 'EVENT', label: 'Event Notices' },
  { value: 'EMERGENCY', label: 'Emergency Notices' },
  { value: 'MAINTENANCE', label: 'Maintenance Notices' },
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
    { label: 'Monitoring', path: '/admin/monitoring', icon: 'Activity' },
    { label: 'Security', path: '/admin/security', icon: 'Shield' },
    { label: 'Logs', path: '/admin/logs', icon: 'FileSpreadsheet' },
    { label: 'Backups', path: '/admin/backups', icon: 'HardDrive' },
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
