import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, Menu, Search } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { NAV_ITEMS, PROFILE_PATHS } from '@/lib/constants';
import { cn, getInitials } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import AppearanceMenu from '@/components/common/AppearanceMenu';
import CommandPalette from '@/components/common/CommandPalette';

export default function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('kes_sidebar_collapsed') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    const onCollapse = (e: Event) => {
      const custom = e as CustomEvent<boolean>;
      if (typeof custom.detail === 'boolean') {
        setSidebarCollapsed(custom.detail);
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('kes:sidebar-collapsed', onCollapse);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('kes:sidebar-collapsed', onCollapse);
    };
  }, []);

  const extraItems = useMemo(() => {
    if (!user) return [];
    const items = NAV_ITEMS[user.role as keyof typeof NAV_ITEMS] || [];
    return items.map((item) => ({
      id: item.path,
      label: item.label,
      hint: item.path,
      action: () => navigate(item.path),
    }));
  }, [user, navigate]);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  if (!user) return null;

  const roleLabel =
    user.role === 'ADMIN'
      ? 'Administration'
      : user.role === 'TEACHER'
      ? 'Faculty'
      : 'Student';

  const profilePath =
    PROFILE_PATHS[user.role as keyof typeof PROFILE_PATHS] || '/login';

  const today = new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(new Date());

  return (
    <>
      <header
        className={cn(
          'fixed top-0 right-0 left-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-border/80 bg-background/95 px-3 backdrop-blur-md transition-[left] duration-200 sm:gap-3 sm:px-5 lg:px-8',
          sidebarCollapsed ? 'lg:left-[68px]' : 'lg:left-60'
        )}
      >
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('kes:toggle-mobile-nav'))}
            aria-label="Open navigation menu"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-border bg-card text-foreground transition-colors hover:bg-secondary lg:hidden"
          >
            <Menu className="h-[16px] w-[16px]" />
          </button>

          <div className="flex min-w-0 items-baseline gap-3">
            <span className="truncate font-display text-[17px] font-medium tracking-[-0.015em] text-foreground whitespace-nowrap">
              {roleLabel} <em className="italic font-normal text-muted-foreground">Portal</em>
            </span>
            <span className="hidden h-3 w-px bg-border sm:inline-block" aria-hidden="true" />
            <span className="hidden font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted-foreground sm:inline whitespace-nowrap">
              {today}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="hidden h-9 items-center gap-2 rounded-full border border-border bg-card px-3.5 text-[12.5px] text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground whitespace-nowrap md:inline-flex"
          >
            <Search className="h-3.5 w-3.5 text-brass" />
            <span>Jump to...</span>
            <kbd className="ml-4 rounded-full border border-border bg-secondary px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
              ⌘K
            </kbd>
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            aria-label="Search workspace"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground md:hidden"
          >
            <Search className="h-4 w-4" />
          </button>

          <AppearanceMenu align="right" compact />

          <div className="hidden items-center gap-2 border-l border-border pl-3 sm:flex">
            <Link
              to={profilePath}
              title="Manage profile"
              aria-label="Manage profile"
              className="rounded-full transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <Avatar className="h-8 w-8 rounded-full border border-border">
                <AvatarImage src={user.profile?.imageUrl} />
                <AvatarFallback className="rounded-full bg-primary font-mono text-[10px] font-medium text-primary-foreground">
                  {getInitials(user.profile?.firstName, user.profile?.lastName, user.username || roleLabel)}
                </AvatarFallback>
              </Avatar>
            </Link>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            aria-label="Sign out"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-[12.5px] font-medium text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground whitespace-nowrap sm:px-3.5"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </header>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        extraItems={extraItems}
        onStartTour={() => {
          const role = user.role as 'ADMIN' | 'TEACHER' | 'STUDENT';
          try {
            window.localStorage.removeItem(`kes_lms_tour_dismissed_${role}`);
          } catch {
            // ignore storage errors
          }
          navigate(`/${role.toLowerCase()}/dashboard`);
          window.dispatchEvent(new CustomEvent('kes:open-tour', { detail: { role } }));
        }}
      />
    </>
  );
}
