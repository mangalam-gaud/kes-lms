import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
  ShieldCheck,
  BookOpen,
  GraduationCap,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../../../hooks/useAuth';
import { loginFormSchema, LoginFormData } from '../../../validators/auth';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { DEMO_ACCOUNTS, type DemoAccount } from '@/components/auth/demoAccounts';
import { cn } from '@/lib/utils';

const ROLE_ICONS = {
  ADMIN: ShieldCheck,
  TEACHER: BookOpen,
  STUDENT: GraduationCap,
} as const;

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, isAuthenticated, isLoading } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [activeDemoId, setActiveDemoId] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginFormSchema),
  });

  if (isAuthenticated) {
    navigate('/', { replace: true });
    return null;
  }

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
      setActiveDemoId(null);
      if (typeof payload === 'object' && payload?.mustChangePassword) {
        navigate('/change-password', { replace: true, state: { force: true } });
      } else if (typeof payload === 'object' && payload?.user?.role) {
        navigate(`/${payload.user.role.toLowerCase()}/dashboard`, { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    } catch {
      setActiveDemoId(null);
      setError('Unable to sign in right now. Please check your credentials and try again.');
    }
  };

  const onSubmit = async (data: LoginFormData) => {
    await performLogin(data.username, data.password);
  };

  const handleDemoLogin = async (account: DemoAccount) => {
    await performLogin(account.username, account.password, account.id);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9A7426]">
          Portal sign in
        </p>
        <h1 className="font-serif text-[30px] font-medium leading-tight tracking-[-0.02em] text-[#0E1F3D]">
          Sign in to KES LMS
        </h1>
        <p className="text-sm text-[#5E6573]">
          Enter your institute credentials or select a demo account for instant access.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-[#FECDD3] bg-[#FFF1F2] px-4 py-3 text-sm text-[#9F1239]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="username" className="text-xs font-semibold uppercase tracking-[0.06em] text-[#374151]">
            Username
          </Label>
          <Input
            id="username"
            autoComplete="username"
            placeholder="Enter your institute ID"
            className="h-11 rounded-lg border-[#D8D5CE] bg-[#FAF9F6] text-[#0E1F3D] placeholder:text-[#9CA3AF] focus-visible:border-[#1D4ED8] focus-visible:bg-white focus-visible:ring-[#1D4ED8]/20"
            {...register('username')}
          />
          {errors.username && (
            <p className="text-xs font-medium text-[#B0183A]">{errors.username.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password" className="text-xs font-semibold uppercase tracking-[0.06em] text-[#374151]">
              Password
            </Label>
            <Link
              to="/forgot-password"
              className="text-xs font-medium text-[#1D4ED8] transition-opacity hover:opacity-75"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
              className="h-11 rounded-lg border-[#D8D5CE] bg-[#FAF9F6] pr-11 text-[#0E1F3D] placeholder:text-[#9CA3AF] focus-visible:border-[#1D4ED8] focus-visible:bg-white focus-visible:ring-[#1D4ED8]/20"
              {...register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-[#6B7280] transition-colors hover:text-[#0E1F3D]"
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
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#0E1F3D] px-5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#17305C] disabled:opacity-60"
        >
          {isLoading && !activeDemoId && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>{isLoading && !activeDemoId ? 'Signing in...' : 'Sign in'}</span>
        </button>
      </form>

      {/* Direct Demo Access */}
      <div className="border-t border-[#EAE8E2] pt-5">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#6B7280]">
            Direct demo access
          </span>
          <span className="text-[11px] font-medium text-[#9A7426]">One-click sign in</span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {DEMO_ACCOUNTS.map((account) => {
            const Icon = ROLE_ICONS[account.role];
            const isBusy = isLoading && activeDemoId === account.id;
            return (
              <button
                key={account.id}
                type="button"
                disabled={isLoading}
                onClick={() => void handleDemoLogin(account)}
                className="group flex items-center justify-between gap-2 rounded-xl border border-[#E4E2DC] bg-[#FAF9F6] px-3.5 py-2.5 text-left transition-all duration-150 hover:border-[#0E1F3D]/35 hover:bg-white hover:shadow-sm disabled:opacity-60"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={cn(
                      'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors',
                      account.role === 'ADMIN'
                        ? 'bg-[#0E1F3D]/10 text-[#0E1F3D] group-hover:bg-[#0E1F3D] group-hover:text-white'
                        : account.role === 'TEACHER'
                          ? 'bg-[#1D4ED8]/10 text-[#1D4ED8] group-hover:bg-[#1D4ED8] group-hover:text-white'
                          : 'bg-[#0D7A5F]/10 text-[#0D7A5F] group-hover:bg-[#0D7A5F] group-hover:text-white'
                    )}
                  >
                    {isBusy ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Icon className="h-4 w-4" />
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-semibold text-[#0E1F3D]">
                      {account.shortName}
                    </span>
                    <span className="block truncate text-[10.5px] text-[#5E6573]">
                      {account.subtitle}
                    </span>
                  </span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#9CA3AF] transition-transform group-hover:translate-x-0.5 group-hover:text-[#0E1F3D]" />
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-[#EAE8E2] pt-5 text-center text-sm text-[#5E6573]">
        New student or faculty member?{' '}
        <Link
          to="/signup"
          className="font-medium text-[#1D4ED8] transition-opacity hover:opacity-75"
        >
          Request access
        </Link>
      </div>
    </div>
  );
}
