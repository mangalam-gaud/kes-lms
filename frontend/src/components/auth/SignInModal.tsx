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
      if (typeof payload === 'object' && payload?.mustChangePassword) {
        navigate('/change-password', { replace: true, state: { force: true } });
      } else if (typeof payload === 'object' && payload?.user?.role) {
        navigate(`/${payload.user.role.toLowerCase()}/dashboard`, { replace: true });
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1F3D]/55 p-4 backdrop-blur-[3px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-fade-up relative max-h-[calc(100dvh-2rem)] w-full max-w-[440px] overflow-y-auto rounded-2xl border border-[#E4E2DC] bg-white shadow-2xl">
        {/* Subtle navy & gold top crest bar */}
        <div className="h-1 w-full bg-gradient-to-r from-[#0E1F3D] via-[#1D4ED8] to-[#C9A24B]" />

        <div className="p-6 sm:p-8">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="absolute right-5 top-6 flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4E2DC] text-[#5E6573] transition-colors hover:bg-[#F5F4F0] hover:text-[#0E1F3D]"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="space-y-4">
            <BrandLogo size="sm" tone="dark" />

            <div className="space-y-1">
              <h2
                id="signin-modal-title"
                className="font-serif text-[26px] font-medium leading-tight tracking-[-0.02em] text-[#0E1F3D]"
              >
                Welcome back
              </h2>
              <p className="text-sm text-[#5E6573]">
                Sign in with your campus account or pick a demo profile.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-[#FECDD3] bg-[#FFF1F2] px-3.5 py-2.5 text-sm text-[#9F1239]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="modal-username" className="text-xs font-semibold uppercase tracking-[0.06em] text-[#374151]">
                Username
              </Label>
              <Input
                id="modal-username"
                autoComplete="username"
                placeholder="Enter your institute ID"
                className="h-10 rounded-lg border-[#D8D5CE] bg-[#FAF9F6] text-[#0E1F3D] placeholder:text-[#9CA3AF] focus-visible:border-[#1D4ED8] focus-visible:bg-white focus-visible:ring-[#1D4ED8]/20"
                {...register('username')}
              />
              {errors.username && (
                <p className="text-xs font-medium text-[#B0183A]">{errors.username.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="modal-password" className="text-xs font-semibold uppercase tracking-[0.06em] text-[#374151]">
                  Password
                </Label>
                <Link
                  to="/forgot-password"
                  onClick={onClose}
                  className="text-xs font-medium text-[#1D4ED8] transition-opacity hover:opacity-75"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Input
                  id="modal-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  className="h-10 rounded-lg border-[#D8D5CE] bg-[#FAF9F6] pr-10 text-[#0E1F3D] placeholder:text-[#9CA3AF] focus-visible:border-[#1D4ED8] focus-visible:bg-white focus-visible:ring-[#1D4ED8]/20"
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-0 top-0 flex h-10 w-10 items-center justify-center text-[#6B7280] transition-colors hover:text-[#0E1F3D]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs font-medium text-[#B0183A]">{errors.password.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="mt-1 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#0E1F3D] px-5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#17305C] disabled:opacity-60"
            >
              {isLoading && !activeDemoId && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{isLoading && !activeDemoId ? 'Signing in...' : 'Sign in'}</span>
            </button>
          </form>

          {/* Direct Demo Accounts */}
          <div className="mt-5 border-t border-[#EAE8E2] pt-4">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#6B7280]">
                Direct demo access
              </span>
              <span className="text-[11px] text-[#9A7426] font-medium">One-click sign in</span>
            </div>

            <div className="grid grid-cols-1 gap-2 min-[400px]:grid-cols-2">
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
                      'group flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition-all duration-150 disabled:opacity-60',
                      isHighlighted
                        ? 'border-[#1D4ED8]/50 bg-[#EFF6FF] hover:border-[#1D4ED8]'
                        : 'border-[#E4E2DC] bg-[#FAF9F6] hover:border-[#0E1F3D]/35 hover:bg-white hover:shadow-sm'
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={cn(
                          'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors',
                          account.role === 'ADMIN'
                            ? 'bg-[#0E1F3D]/10 text-[#0E1F3D] group-hover:bg-[#0E1F3D] group-hover:text-white'
                            : account.role === 'TEACHER'
                              ? 'bg-[#1D4ED8]/10 text-[#1D4ED8] group-hover:bg-[#1D4ED8] group-hover:text-white'
                              : 'bg-[#0D7A5F]/10 text-[#0D7A5F] group-hover:bg-[#0D7A5F] group-hover:text-white'
                        )}
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Icon className="h-3.5 w-3.5" />
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-semibold text-[#0E1F3D]">
                          {account.shortName}
                        </span>
                        <span className="block truncate text-[10.5px] text-[#5E6573]">
                          {account.roleLabel}
                        </span>
                      </span>
                    </span>
                    <ArrowRight className="h-3 w-3 shrink-0 text-[#9CA3AF] transition-transform group-hover:translate-x-0.5 group-hover:text-[#0E1F3D]" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5 border-t border-[#EAE8E2] pt-4 text-center text-xs text-[#5E6573]">
            New to KES LMS?{' '}
            <Link
              to="/signup"
              onClick={onClose}
              className="font-medium text-[#1D4ED8] transition-opacity hover:opacity-75"
            >
              Request account access
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
