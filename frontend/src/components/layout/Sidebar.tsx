import { useState, useEffect, useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Activity,
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Brain,
  Building2,
  Calendar,
  Camera,
  ChevronLeft,
  ClipboardCheck,
  Download,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  GraduationCap,
  HardDrive,
  Layers,
  LayoutDashboard,
  Mail,
  Megaphone,
  Menu,
  MessageSquare,
  ScrollText,
  Shield,
  Smartphone,
  User,
  Users,
  Video,
  X,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { NAV_ITEMS, PROFILE_PATHS } from '@/lib/constants';
import { useAuth } from '@/hooks/useAuth';
import BrandLogo, { BrandLogoMark } from '@/components/common/BrandLogo';

const STORAGE_KEY = 'kes_sidebar_collapsed';

const ICON_MAP: Record<string, LucideIcon> = {
  LayoutDashboard,
  Users,
  Building2,
  GraduationCap,
  ChalkboardTeacher: Users,
  Layers,
  Calendar,
  Video,
  ClipboardCheck,
  FileText,
  ScrollText,
  Megaphone,
  Bell,
  Mail,
  BarChart3,
  Brain,
  Activity,
  Shield,
  FileSpreadsheet,
  HardDrive,
  Smartphone,
  BookOpen,
  Camera,
  FolderOpen,
  MessageSquare,
  Award,
  Download,
  User,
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
      label: 'Directory',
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
      label: 'System',
      paths: [
        '/admin/monitoring',
        '/admin/security',
        '/admin/backups',
        '/admin/pwa',
        '/admin/profile',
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
      label: 'Resources',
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

function NavIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICON_MAP[name];
  if (!Icon) return <span className={cn('block h-4 w-4 shrink-0', className)} />;
  return <Icon className={cn('h-[16px] w-[16px] shrink-0 stroke-[1.65]', className)} />;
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

  useEffect(() => {
    const onToggle = () => setMobileOpen((prev) => !prev);
    window.addEventListener('kes:toggle-mobile-nav', onToggle);
    return () => window.removeEventListener('kes:toggle-mobile-nav', onToggle);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, collapsed ? '1' : '0');
    } catch {
      // ignore storage errors
    }
    window.dispatchEvent(new CustomEvent('kes:sidebar-collapsed', { detail: collapsed }));
  }, [collapsed]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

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

  const displayName =
    `${user.profile?.firstName || ''} ${user.profile?.lastName || ''}`.trim() ||
    user.username ||
    user.role;
  const profilePath =
    PROFILE_PATHS[user.role as keyof typeof PROFILE_PATHS] || '/login';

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
          'group relative flex items-center gap-2.5 rounded-lg px-2.5 py-[7px] text-[13px] transition-colors duration-150 whitespace-nowrap',
          isActive
            ? 'bg-primary-soft font-semibold text-primary-soft-foreground'
            : 'font-medium text-muted-foreground hover:bg-secondary hover:text-foreground',
          isRail && 'justify-center px-0 py-2'
        )}
      >
        <NavIcon
          name={item.icon}
          className={cn(
            'transition-colors',
            isActive
              ? 'text-primary'
              : 'text-muted-foreground/80 group-hover:text-foreground'
          )}
        />
        {!isRail && <span className="truncate">{item.label}</span>}
      </Link>
    );
  };

  return (
    <>
      {/* Desktop persistent reading-room rail */}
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
          {!collapsed ? (
            <Link to="/" className="min-w-0 truncate transition-opacity hover:opacity-80">
              <BrandLogo size="sm" subtitle="Mumbai" />
            </Link>
          ) : (
            <Link to="/" className="transition-opacity hover:opacity-80" title="KES Shroff College">
              <BrandLogoMark className="h-7 w-7" />
            </Link>
          )}
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse sidebar"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
        </div>

        <nav
          aria-label="Workspace navigation"
          className="flex-1 space-y-5 overflow-y-auto px-2.5 py-5 scrollbar-hide"
        >
          {groups.map((group, idx) => (
            <div
              key={group.label}
              className={cn('space-y-1', idx > 0 && 'border-t border-border/60 pt-4')}
            >
              {!collapsed && (
                <p className="editorial-kicker px-2.5 pb-1 text-muted-foreground/70">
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
          <div className="flex justify-center border-t border-border p-3">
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
          <Link
            to={profilePath}
            title="Manage profile"
            aria-label={`Manage profile for ${displayName}`}
            className="block shrink-0 border-t border-border bg-secondary/40 px-4 py-3.5 transition-colors hover:bg-secondary/80"
          >
            <p className="truncate text-[13.5px] font-semibold text-foreground">
              {displayName}
            </p>
            <p className="mt-0.5 truncate text-[11.5px] font-medium capitalize text-muted-foreground">
              {user.role.toLowerCase()} account
            </p>
          </Link>
        )}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Portal navigation menu"
        >
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 flex w-[284px] max-w-[85vw] flex-col border-r border-border bg-card shadow-elevated">
            <div className="flex h-14 shrink-0 items-center justify-between border-b border-border px-4">
              <Link to="/" onClick={() => setMobileOpen(false)} className="min-w-0 truncate">
                <BrandLogo size="sm" subtitle="Mumbai" />
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav
              aria-label="Mobile workspace navigation"
              className="flex-1 space-y-5 overflow-y-auto px-3 py-5 scrollbar-hide"
            >
              {groups.map((group, idx) => (
                <div
                  key={group.label}
                  className={cn('space-y-1', idx > 0 && 'border-t border-border/60 pt-4')}
                >
                  <p className="editorial-kicker px-2.5 pb-1 text-muted-foreground/75">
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

            <Link
              to={profilePath}
              onClick={() => setMobileOpen(false)}
              title="Manage profile"
              aria-label={`Manage profile for ${displayName}`}
              className="block shrink-0 border-t border-border bg-secondary/40 px-4 py-3.5 pb-[calc(0.85rem+env(safe-area-inset-bottom))] transition-colors hover:bg-secondary/80"
            >
              <p className="truncate text-[13.5px] font-semibold text-foreground">
                {displayName}
              </p>
              <p className="mt-0.5 truncate text-[11.5px] font-medium capitalize text-muted-foreground">
                {user.role.toLowerCase()} account
              </p>
            </Link>
          </aside>
        </div>
      )}

      {/* Mobile bottom tab bar */}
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
                  'relative flex min-h-[54px] min-w-0 flex-col items-center justify-center gap-1 px-1 py-1.5 text-[10.5px] font-medium transition-colors',
                  isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 left-3 right-3 h-[2px] rounded-full bg-primary"
                  />
                )}
                <NavIcon name={item.icon} className={isActive ? 'text-primary' : ''} />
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
              'flex min-h-[54px] min-w-0 flex-col items-center justify-center gap-1 px-1 py-1.5 text-[10.5px] font-medium transition-colors',
              mobileOpen ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <Menu className="h-[16px] w-[16px] stroke-[1.65]" />
            <span className="truncate">More</span>
          </button>
        </div>
      </nav>
    </>
  );
}
