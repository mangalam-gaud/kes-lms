import { useState, useEffect, useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronLeft, Menu, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { NAV_ITEMS } from '@/lib/constants';
import { useAuth } from '@/hooks/useAuth';
import BrandLogo, { BrandLogoMark } from '@/components/common/BrandLogo';

const STORAGE_KEY = 'kes_sidebar_collapsed';

const iconMap: Record<string, React.ReactNode> = {
  LayoutDashboard: (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <rect width="7" height="9" x="3" y="3" rx="1" />
      <rect width="7" height="5" x="14" y="3" rx="1" />
      <rect width="7" height="9" x="14" y="12" rx="1" />
      <rect width="7" height="5" x="3" y="16" rx="1" />
    </svg>
  ),
  Users: (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  Building2: (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z" />
      <path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2" />
      <path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2" />
      <path d="M10 6h4" />
      <path d="M10 10h4" />
      <path d="M10 14h4" />
      <path d="M10 18h4" />
    </svg>
  ),
  GraduationCap: (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
      <path d="M6 12v5c3 3 9 3 12 0v-5" />
    </svg>
  ),
  ChalkboardTeacher: (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  Layers: (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.57 3.91a2 2 0 0 0 1.66 0l8.57-3.9a1 1 0 0 0 0-1.83Z" />
      <path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65" />
      <path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65" />
    </svg>
  ),
  Calendar: (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
      <line x1="16" x2="16" y1="2" y2="6" />
      <line x1="8" x2="8" y1="2" y2="6" />
      <line x1="3" x2="21" y1="10" y2="10" />
    </svg>
  ),
  Video: (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="m22 8-6 4 6 4V8Z" />
      <rect width="14" height="12" x="2" y="6" rx="2" ry="2" />
    </svg>
  ),
  ClipboardCheck: (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <rect width="8" height="4" x="8" y="2" rx="1" ry="1" />
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      <path d="m9 14 2 2 4-4" />
    </svg>
  ),
  FileText: (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" x2="8" y1="13" y2="13" />
      <line x1="16" x2="8" y1="17" y2="17" />
      <polyline points="10 9 9 9 8 9" />
    </svg>
  ),
  ScrollText: (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 17H5c-1 0-2 .5-2 2s1 2 2 2h14c1 0 2-.5 2-2s-1-2-2-2" />
      <path d="M5 17V3h14v14" />
      <path d="M8 7h8" />
      <path d="M8 11h6" />
    </svg>
  ),
  Megaphone: (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="m3 11 18-5v12L3 14v-3Z" />
      <path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" />
    </svg>
  ),
  Bell: (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 8a6 6 0 0 1 12 0c0 7 4 9 4 9H2s4-2 4-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  ),
  Mail: (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  ),
  BarChart3: (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 3v18h18" />
      <path d="m19 9-5 5-4-4-3 3" />
    </svg>
  ),
  Brain: (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 4a4 4 0 0 1 3.5 6A4 4 0 1 1 12 4Z" />
      <path d="M12 20v-6" />
      <path d="M8 12h8" />
      <path d="M7 18.5a4 4 0 0 1-2-7.5A4 4 0 0 1 7 6" />
      <path d="M17 18.5a4 4 0 0 0 2-7.5A4 4 0 0 0 17 6" />
    </svg>
  ),
  Activity: (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2" />
    </svg>
  ),
  Shield: (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  ),
  FileSpreadsheet: (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="8" x2="16" y1="13" y2="13" />
      <line x1="8" x2="16" y1="17" y2="17" />
      <line x1="8" x2="10" y1="9" y2="9" />
    </svg>
  ),
  HardDrive: (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <line x1="22" x2="2" y1="12" y2="12" />
      <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
      <line x1="6" x2="6.01" y1="16" y2="16" />
      <line x1="10" x2="10.01" y1="16" y2="16" />
    </svg>
  ),
  Smartphone: (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <rect width="14" height="20" x="5" y="2" rx="2" ry="2" />
      <line x1="12" x2="12.01" y1="18" y2="18" />
    </svg>
  ),
  BookOpen: (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
      <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
    </svg>
  ),
  Camera: (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
      <circle cx="12" cy="13" r="3" />
    </svg>
  ),
  FolderOpen: (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="m6 14 1.45-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.55 6a2 2 0 0 1-1.94 1.5H4a2 2 0 0 1-2-2V5c0-1.1.9-2 2-2h3.93a2 2 0 0 1 1.66.9l.82 1.2a2 2 0 0 0 1.66.9H18a2 2 0 0 1 2 2v2" />
    </svg>
  ),
  MessageSquare: (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  ),
  Award: (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="6" />
      <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
    </svg>
  ),
  Download: (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" x2="12" y1="15" y2="3" />
    </svg>
  ),
  User: (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  ),
};

interface NavItem {
  readonly label: string;
  readonly path: string;
  readonly icon: string;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const ROLE_GROUP_LAYOUT: Record<string, Array<{ label: string; paths: string[] }>> = {
  ADMIN: [
    { label: 'Overview', paths: ['/admin/dashboard'] },
    {
      label: 'People & Setup',
      paths: [
        '/admin/institute',
        '/admin/academic',
        '/admin/students',
        '/admin/teachers',
        '/admin/batches',
      ],
    },
    {
      label: 'Academics',
      paths: [
        '/admin/timetable',
        '/admin/lectures',
        '/admin/attendance',
        '/admin/assignments',
        '/admin/exams',
      ],
    },
    {
      label: 'Communication',
      paths: [
        '/admin/notices',
        '/admin/notifications',
        '/admin/mailer',
        '/admin/reports',
        '/admin/ai',
      ],
    },
    {
      label: 'Portal',
      paths: [
        '/admin/monitoring',
        '/admin/security',
        '/admin/backups',
        '/admin/pwa',
      ],
    },
  ],
  TEACHER: [
    { label: 'Overview', paths: ['/teacher/dashboard'] },
    {
      label: 'Classes',
      paths: [
        '/teacher/students',
        '/teacher/batches',
        '/teacher/subjects',
        '/teacher/timetable',
      ],
    },
    {
      label: 'Teaching',
      paths: [
        '/teacher/live',
        '/teacher/recordings',
        '/teacher/attendance',
        '/teacher/assignments',
        '/teacher/exams',
      ],
    },
    {
      label: 'Tools',
      paths: [
        '/teacher/notices',
        '/teacher/resources',
        '/teacher/knowledge',
        '/teacher/chat',
        '/teacher/reports',
      ],
    },
  ],
  STUDENT: [
    { label: 'Overview', paths: ['/student/dashboard'] },
    {
      label: 'Schedule',
      paths: [
        '/student/timetable',
        '/student/live',
        '/student/recordings',
        '/student/attendance',
      ],
    },
    {
      label: 'Coursework',
      paths: [
        '/student/assignments',
        '/student/exams',
        '/student/results',
      ],
    },
    {
      label: 'Campus',
      paths: [
        '/student/notices',
        '/student/downloads',
        '/student/chat',
        '/student/profile',
      ],
    },
  ],
};

function isRouteActive(pathname: string, itemPath: string): boolean {
  if (pathname === itemPath) return true;
  if (itemPath.endsWith('/dashboard')) return false;
  return pathname.startsWith(`${itemPath}/`);
}

export default function Sidebar() {
  const { user } = useAuth();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: readonly NavItem[] = useMemo(() => {
    if (!user) return [];
    return NAV_ITEMS[user.role as keyof typeof NAV_ITEMS] || [];
  }, [user]);

  const groups: NavGroup[] = useMemo(() => {
    if (!user) return [];
    const layout = ROLE_GROUP_LAYOUT[user.role];
    if (!layout) return [{ label: 'Navigation', items: [...navItems] }];

    const byPath = new Map<string, NavItem>(navItems.map((item) => [item.path, item]));
    const assigned = new Set<string>();

    const built: NavGroup[] = layout
      .map((section) => {
        const items = section.paths
          .map((p) => byPath.get(p))
          .filter((item): item is NavItem => Boolean(item));
        items.forEach((i) => assigned.add(i.path));
        return { label: section.label, items };
      })
      .filter((g) => g.items.length > 0);

    const remaining = navItems.filter((item) => !assigned.has(item.path));
    if (remaining.length > 0) {
      built.push({ label: 'More', items: remaining });
    }
    return built;
  }, [user, navItems]);

  // Listen for header mobile drawer toggle
  useEffect(() => {
    const onToggle = () => setMobileOpen((prev) => !prev);
    window.addEventListener('kes:toggle-mobile-nav', onToggle);
    return () => window.removeEventListener('kes:toggle-mobile-nav', onToggle);
  }, []);

  // Broadcast collapse changes to layouts and header
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, collapsed ? '1' : '0');
    } catch {
      // ignore storage errors
    }
    window.dispatchEvent(new CustomEvent('kes:sidebar-collapsed', { detail: collapsed }));
  }, [collapsed]);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // Close mobile drawer on Escape + lock body scroll when open
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [mobileOpen]);

  if (!user) return null;

  const renderLink = (item: NavItem, isRail: boolean, onClick?: () => void) => {
    const isActive = isRouteActive(location.pathname, item.path);
    return (
      <Link
        key={item.path}
        to={item.path}
        onClick={onClick}
        title={isRail ? item.label : undefined}
        aria-current={isActive ? 'page' : undefined}
        className={cn(
          'group relative flex items-center gap-2.5 rounded-md px-2.5 py-[6.5px] text-[13px] transition-colors duration-150 whitespace-nowrap',
          isActive
            ? 'bg-primary-soft font-medium text-primary-soft-foreground'
            : 'font-normal text-muted-foreground hover:bg-secondary/70 hover:text-foreground',
          isRail && 'justify-center px-0 py-2'
        )}
      >
        <span
          className={cn(
            'shrink-0 transition-colors',
            isActive
              ? 'text-primary'
              : 'text-muted-foreground/80 group-hover:text-foreground'
          )}
        >
          {iconMap[item.icon] || <span className="block h-[17px] w-[17px]" />}
        </span>
        {!isRail && <span className="truncate">{item.label}</span>}
      </Link>
    );
  };

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside
        className={cn(
          'fixed top-0 left-0 z-40 hidden h-dvh border-r border-border bg-card transition-[width] duration-200 lg:flex lg:flex-col',
          collapsed ? 'w-[68px]' : 'w-60'
        )}
      >
        <div
          className={cn(
            'flex h-14 shrink-0 items-center border-b border-border px-4',
            collapsed ? 'justify-center px-2' : 'justify-between'
          )}
        >
          {!collapsed && (
            <Link to="/" className="min-w-0 truncate transition-opacity hover:opacity-80">
              <BrandLogo size="sm" />
            </Link>
          )}
          {collapsed && (
            <Link to="/" className="transition-opacity hover:opacity-80" title="KES LMS">
              <BrandLogoMark className="h-7 w-7" />
            </Link>
          )}
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse sidebar"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
        </div>

        <nav
          aria-label="Workspace navigation"
          className="flex-1 space-y-5 overflow-y-auto px-2.5 py-4 scrollbar-hide"
        >
          {groups.map((group) => (
            <div key={group.label} className="space-y-0.5">
              {!collapsed && (
                <p className="px-2.5 pb-1 text-[11.5px] font-medium text-muted-foreground/75">
                  {group.label}
                </p>
              )}
              <div className="space-y-0.5">
                {group.items.map((item) => renderLink(item, collapsed))}
              </div>
            </div>
          ))}
        </nav>

        {collapsed ? (
          <div className="border-t border-border p-3 flex justify-center">
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              aria-label="Expand sidebar"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              <ChevronLeft className="h-4 w-4 rotate-180" />
            </button>
          </div>
        ) : (
          <div className="shrink-0 border-t border-border px-3.5 py-3">
            <div className="min-w-0">
              <p className="truncate text-[12.5px] font-medium text-foreground">
                {`${user.profile?.firstName || ''} ${user.profile?.lastName || ''}`.trim() || user.username || user.role}
              </p>
              <p className="truncate text-[11px] text-muted-foreground capitalize">
                {user.role.toLowerCase()} account
              </p>
            </div>
          </div>
        )}
      </aside>

      {/* Mobile slide-over full navigation drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Portal navigation menu"
        >
          <div
            className="fixed inset-0 bg-[#0e1117]/60 backdrop-blur-[2px] transition-opacity"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 flex w-[280px] max-w-[85vw] flex-col border-r border-border bg-card shadow-2xl">
            <div className="flex h-14 shrink-0 items-center justify-between border-b border-border px-4">
              <Link
                to="/"
                onClick={() => setMobileOpen(false)}
                className="min-w-0 truncate"
              >
                <BrandLogo size="sm" />
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav
              aria-label="Mobile workspace navigation"
              className="flex-1 space-y-5 overflow-y-auto px-3 py-4 scrollbar-hide"
            >
              {groups.map((group) => (
                <div key={group.label} className="space-y-1">
                  <p className="px-3 pb-1 text-[12px] font-medium text-muted-foreground/80">
                    {group.label}
                  </p>
                  <div className="space-y-0.5">
                    {group.items.map((item) =>
                      renderLink(item, false, () => setMobileOpen(false))
                    )}
                  </div>
                </div>
              ))}
            </nav>

            <div className="shrink-0 border-t border-border px-4 py-3 text-xs text-muted-foreground pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
              <p className="font-medium text-foreground truncate">
                {`${user.profile?.firstName || ''} ${user.profile?.lastName || ''}`.trim() || user.username || user.role}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-muted-foreground capitalize">
                {user.role.toLowerCase()} account
              </p>
            </div>
          </aside>
        </div>
      )}

      {/* Mobile bottom tab bar (4 primary routes + full menu trigger) */}
      <nav
        aria-label="Quick navigation"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      >
        <div className="grid grid-cols-5">
          {navItems.slice(0, 4).map((item) => {
            const isActive = isRouteActive(location.pathname, item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'relative flex min-h-[52px] min-w-0 flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[10px] font-medium transition-colors',
                  isActive
                    ? 'text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 left-3 right-3 h-[2px] rounded-full bg-primary"
                  />
                )}
                {iconMap[item.icon]}
                <span className="w-full truncate text-center">{item.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open full navigation menu"
            aria-expanded={mobileOpen}
            className={cn(
              'flex min-h-[52px] min-w-0 flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[10px] font-medium transition-colors',
              mobileOpen
                ? 'text-primary'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <Menu className="h-[18px] w-[18px]" />
            <span className="truncate">Menu</span>
          </button>
        </div>
      </nav>
    </>
  );
}
