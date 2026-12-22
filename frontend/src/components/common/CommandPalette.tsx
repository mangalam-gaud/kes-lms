import { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  LogIn,
  LogOut,
  UserPlus,
  Sun,
  Moon,
  LayoutDashboard,
  Palette,
  ArrowRight,
  KeyRound,
  X,
  Compass,
  Settings,
  User,
} from 'lucide-react';
import { useTheme, ACCENT_THEMES } from '@/contexts/ThemeContext';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  extraItems?: ReadonlyArray<{
    id: string;
    label: string;
    hint: string;
    action: () => void;
  }>;
  onStartTour?: () => void;
}

export default function CommandPalette({
  open,
  onClose,
  extraItems = [],
  onStartTour,
}: CommandPaletteProps) {
  const navigate = useNavigate();
  const { setTheme, setAccent } = useTheme();
  const { user, isAuthenticated, logout } = useAuth();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const actions = useMemo(() => {
    const navItems = extraItems.map((item) => ({
      id: item.id,
      group: 'Workspace',
      label: item.label,
      hint: 'Page',
      icon: LayoutDashboard,
      run: () => {
        item.action();
        onClose();
      },
    }));

    const accountItems = isAuthenticated && user
      ? [
          ...(user.role === 'STUDENT'
            ? [
                {
                  id: 'student-profile',
                  group: 'Account',
                  label: 'Open my profile',
                  hint: 'Profile',
                  icon: User,
                  run: () => {
                    navigate('/student/profile');
                    onClose();
                  },
                },
                {
                  id: 'student-settings',
                  group: 'Account',
                  label: 'Open settings',
                  hint: 'Settings',
                  icon: Settings,
                  run: () => {
                    navigate('/student/settings');
                    onClose();
                  },
                },
              ]
            : user.role === 'TEACHER'
              ? [
                  {
                    id: 'teacher-profile',
                    group: 'Account',
                    label: 'Open my profile',
                    hint: 'Profile',
                    icon: User,
                    run: () => {
                      navigate('/teacher/my-profile');
                      onClose();
                    },
                  },
                  {
                    id: 'teacher-settings',
                    group: 'Account',
                    label: 'Open settings',
                    hint: 'Settings',
                    icon: Settings,
                    run: () => {
                      navigate('/teacher/settings');
                      onClose();
                    },
                  },
                ]
              : [
                  {
                    id: 'admin-status',
                    group: 'Account',
                    label: 'Platform status overview',
                    hint: 'Status',
                    icon: Settings,
                    run: () => {
                      navigate('/admin/monitoring');
                      onClose();
                    },
                  },
                ]),
          ...(onStartTour
            ? [
                {
                  id: 'start-tour',
                  group: 'Guidance',
                  label: 'Show workspace walkthrough',
                  hint: 'Guide',
                  icon: Compass,
                  run: () => {
                    onStartTour();
                    onClose();
                  },
                },
              ]
            : []),
          {
            id: 'sign-out',
            group: 'Account',
            label: 'Sign out to switch account',
            hint: 'Sign out',
            icon: LogOut,
            run: async () => {
              onClose();
              await logout();
              navigate('/login', { replace: true });
            },
          },
        ]
      : [
          {
            id: 'go-login',
            group: 'Account',
            label: 'Sign in to KES LMS',
            hint: 'Sign in',
            icon: LogIn,
            run: () => {
              navigate('/login');
              onClose();
            },
          },
          {
            id: 'go-signup',
            group: 'Account',
            label: 'Request portal access',
            hint: 'Signup',
            icon: UserPlus,
            run: () => {
              navigate('/signup');
              onClose();
            },
          },
          {
            id: 'go-reset',
            group: 'Account',
            label: 'Reset forgotten password',
            hint: 'Recovery',
            icon: KeyRound,
            run: () => {
              navigate('/forgot-password');
              onClose();
            },
          },
        ];

    const appearanceItems = [
      {
        id: 'mode-dark',
        group: 'Appearance',
        label: 'Switch to Dark mode',
        hint: 'Dark',
        icon: Moon,
        run: () => {
          setTheme('dark');
          onClose();
        },
      },
      {
        id: 'mode-light',
        group: 'Appearance',
        label: 'Switch to Light mode',
        hint: 'Light',
        icon: Sun,
        run: () => {
          setTheme('light');
          onClose();
        },
      },
      ...ACCENT_THEMES.map((item) => ({
        id: `accent-${item.id}`,
        group: 'Color Theme',
        label: `Use ${item.label} accent`,
        hint: 'Theme',
        icon: Palette,
        run: () => {
          setAccent(item.id);
          onClose();
        },
      })),
    ];

    const base = [...navItems, ...accountItems, ...appearanceItems];
    if (!query.trim()) return base;
    const q = query.trim().toLowerCase();
    return base.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        item.hint.toLowerCase().includes(q)
    );
  }, [extraItems, isAuthenticated, logout, navigate, onClose, onStartTour, query, setAccent, setTheme, user]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (actions.length ? (prev + 1) % actions.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          actions.length ? (prev - 1 + actions.length) % actions.length : 0
        );
      } else if (e.key === 'Enter' && actions[activeIndex]) {
        e.preventDefault();
        actions[activeIndex].run();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, actions, activeIndex, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick command palette"
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#0d1210]/70 px-4 pt-[14vh] backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-fade-up w-full max-w-lg overflow-hidden rounded-sm border border-foreground/15 bg-popover text-popover-foreground shadow-[0_24px_60px_-20px_rgba(13,20,16,0.45)]">
        <div className="flex items-center gap-3 border-b border-border px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search pages, actions, or theme..."
            className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="rounded-sm p-1 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 scrollbar-hide">
          {actions.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No matching commands found.
            </p>
          ) : (
            actions.map((item, idx) => {
              const Icon = item.icon;
              const isActive = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={item.run}
                  className={cn(
                    'relative flex w-full items-center justify-between gap-3 rounded-sm px-3 py-2.5 text-left text-sm transition-colors',
                    isActive
                      ? 'bg-primary-soft text-primary-soft-foreground'
                      : 'text-foreground hover:bg-secondary/75'
                  )}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-1.5 left-0 w-[2px] bg-brass"
                    />
                  )}
                  <span className="flex min-w-0 items-center gap-3">
                    <Icon className={cn('h-4 w-4 shrink-0', isActive ? 'text-brass' : 'text-muted-foreground')} />
                    <span className="truncate font-medium">{item.label}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.06em] opacity-75">
                    <span>{item.hint}</span>
                    {isActive && <ArrowRight className="h-3.5 w-3.5" />}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border bg-secondary/40 px-4 py-2.5 text-xs text-muted-foreground">
          <span>Use ↑ ↓ to navigate · Enter to open</span>
          <span className="rounded-sm border border-border bg-card px-1.5 py-0.5 font-mono text-[10.5px] text-foreground">Esc</span>
        </div>
      </div>
    </div>
  );
}
