import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Menu, Search } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { NAV_ITEMS } from '@/lib/constants';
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
      ? 'Administrator'
      : user.role === 'TEACHER'
      ? 'Faculty'
      : 'Student';

  return (
    <>
      <header
        className={cn(
          'fixed top-0 right-0 left-0 z-30 flex h-14 sm:h-16 items-center justify-between gap-2 sm:gap-3 border-b border-border bg-background/95 px-3 backdrop-blur-xl transition-all duration-200 sm:px-5 lg:px-8',
          sidebarCollapsed ? 'lg:left-[72px]' : 'lg:left-64'
        )}
      >
        <div className="flex min-w-0 items-center gap-2 sm:gap-4">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('kes:toggle-mobile-nav'))}
            aria-label="Open navigation menu"
            className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-foreground transition-colors hover:bg-secondary lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>

          <span className="truncate font-display text-sm font-semibold tracking-[-0.01em] text-foreground whitespace-nowrap">
            {roleLabel} Workspace
          </span>

          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="hidden items-center gap-2 rounded-lg border border-border bg-card px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground whitespace-nowrap md:inline-flex"
          >
            <Search className="h-3.5 w-3.5" />
            <span>Search or jump...</span>
            <kbd className="ml-3 rounded border border-border bg-secondary px-1.5 py-0.5 font-mono text-[10px] text-foreground">
              Ctrl K
            </kbd>
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            aria-label="Search workspace"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground md:hidden"
          >
            <Search className="h-4 w-4" />
          </button>

          <AppearanceMenu align="right" compact />

          <div className="hidden items-center gap-2.5 border-l border-border pl-3 sm:flex">
            <Avatar className="h-8 w-8">
              <AvatarImage src={user.profile.imageUrl} />
              <AvatarFallback className="bg-primary text-xs font-semibold text-primary-foreground">
                {getInitials(user.profile.firstName, user.profile.lastName)}
              </AvatarFallback>
            </Avatar>
            <div className="hidden leading-tight md:block">
              <p className="whitespace-nowrap text-sm font-medium text-foreground">
                {user.profile.firstName} {user.profile.lastName}
              </p>
              <p className="whitespace-nowrap text-xs text-muted-foreground">{roleLabel}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            aria-label="Sign out"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-border bg-secondary/70 px-2.5 text-sm font-medium text-foreground transition-colors hover:bg-secondary whitespace-nowrap sm:px-3"
          >
            <LogOut className="h-4 w-4 text-muted-foreground" />
            <span className="hidden sm:inline">Sign Out</span>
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
