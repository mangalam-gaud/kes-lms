import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  X,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
  ShieldCheck,
  BookOpen,
  GraduationCap,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { loginFormSchema, LoginFormData } from '@/validators/auth';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import BrandLogo from '@/components/common/BrandLogo';
import { DEMO_ACCOUNTS, type DemoAccount } from './demoAccounts';
import { cn } from '@/lib/utils';

interface SignInModalProps {
  open: boolean;
  onClose: () => void;
  defaultRole?: 'ADMIN' | 'TEACHER' | 'STUDENT' | null;
}

const ROLE_ICONS = {
  ADMIN: ShieldCheck,
  TEACHER: BookOpen,
  STUDENT: GraduationCap,
} as const;

export default function SignInModal({ open, onClose, defaultRole }: SignInModalProps) {
  const navigate = useNavigate();
  const { login, isLoading } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [activeDemoId, setActiveDemoId] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginFormSchema),
  });

  useEffect(() => {
    if (!open) return;
    setError(null);
    setActiveDemoId(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  const performLogin = async (username: string, password: string, demoId?: string) => {
    setError(null);
    if (demoId) setActiveDemoId(demoId);
    try {
      const result = await login(username, password);
      const payload = result.payload as { mustChangePassword?: boolean; user?: { role?: string } } | string;
      if (result.meta.requestStatus === 'rejected') {
        setError(typeof payload === 'string' ? payload : 'Invalid username or password.');
        setActiveDemoId(null);
        return;
      }
      reset();
      setActiveDemoId(null);
      onClose();
      const role = typeof payload === 'object' && payload?.user?.role ? payload.user.role.toLowerCase() : null;
      if (typeof payload === 'object' && payload?.mustChangePassword) {
        navigate(role === 'admin' ? '/admin/security' : role ? `/${role}/settings` : '/', { replace: true });
      } else if (role) {
        navigate(`/${role}/dashboard`, { replace: true });
      } else {
        navigate('/login', { replace: true });
      }
    } catch {
      setActiveDemoId(null);
      setError('Unable to sign in right now. Please check your details and try again.');
    }
  };

  const onSubmit = async (data: LoginFormData) => {
    await performLogin(data.username, data.password);
  };

  const handleDemoLogin = async (account: DemoAccount) => {
    await performLogin(account.username, account.password, account.id);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="signin-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0e1117]/65 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-fade-up relative max-h-[calc(100dvh-2rem)] w-full max-w-[420px] overflow-y-auto rounded-lg border border-border bg-card p-6 shadow-2xl sm:p-7">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in dialog"
          className="absolute right-5 top-5 flex h-8 w-8 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="space-y-4">
          <BrandLogo size="sm" />
          <div className="space-y-1">
            <h2
              id="signin-modal-title"
              className="font-display text-[22px] font-semibold leading-tight tracking-[-0.02em] text-foreground"
            >
              Sign in to KES Shroff
            </h2>
            <p className="text-[13.5px] text-muted-foreground">
              Enter your campus credentials or open a demo workspace.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-md border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="modal-username" className="text-[13px] font-medium text-foreground">
              Username
            </Label>
            <Input
              id="modal-username"
              autoComplete="username"
              placeholder="Institute ID"
              {...register('username')}
            />
            {errors.username && (
              <p className="text-xs font-medium text-destructive">{errors.username.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="modal-password" className="text-[13px] font-medium text-foreground">
                Password
              </Label>
              <Link
                to="/forgot-password"
                onClick={onClose}
                className="text-xs font-medium text-primary underline-offset-4 hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Input
                id="modal-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter password"
                className="pr-10"
                {...register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-0 top-0 flex h-10 w-10 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && (
              <p className="text-xs font-medium text-destructive">{errors.password.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {isLoading && !activeDemoId && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{isLoading && !activeDemoId ? 'Signing in...' : 'Sign in'}</span>
          </button>
        </form>

        <div className="mt-5 border-t border-border pt-4">
          <div className="mb-2.5 flex items-center justify-between text-xs text-muted-foreground">
            <span className="font-medium text-foreground">Demo workspaces</span>
            <span>Single click</span>
          </div>

          <div className="divide-y divide-border rounded-md border border-border bg-background/50">
            {DEMO_ACCOUNTS.map((account) => {
              const Icon = ROLE_ICONS[account.role];
              const isBusy = isLoading && activeDemoId === account.id;
              const isHighlighted = defaultRole === account.role;
              return (
                <button
                  key={account.id}
                  type="button"
                  disabled={isLoading}
                  onClick={() => void handleDemoLogin(account)}
                  className={cn(
                    'group flex w-full items-center justify-between gap-2.5 px-3.5 py-2.5 text-left transition-colors disabled:opacity-60',
                    isHighlighted
                      ? 'bg-primary-soft'
                      : 'hover:bg-secondary/70'
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    {isBusy ? (
                      <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-muted-foreground" />
                    ) : (
                      <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" />
                    )}
                    <span className="min-w-0 truncate text-xs">
                      <span className="font-medium text-foreground">{account.shortName}</span>
                      <span className="mx-1.5 text-muted-foreground/60" aria-hidden="true">·</span>
                      <span className="text-muted-foreground">{account.roleLabel}</span>
                    </span>
                  </span>
                  <ArrowRight className="h-3 w-3 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
                </button>
              );
            })}
          </div>
        </div>

        <p className="mt-5 border-t border-border pt-4 text-center text-xs text-muted-foreground">
          New to KES Shroff?{' '}
          <Link
            to="/signup"
            onClick={onClose}
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Request account access
          </Link>
        </p>
      </div>
    </div>
  );
}
