import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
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

const ROLE_ICONS = {
  ADMIN: ShieldCheck,
  TEACHER: BookOpen,
  STUDENT: GraduationCap,
} as const;

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, user, isAuthenticated, isLoading } = useAuth();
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

  useEffect(() => {
    if (isAuthenticated && user?.role) {
      navigate(`/${user.role.toLowerCase()}/dashboard`, { replace: true });
    }
  }, [isAuthenticated, user?.role, navigate]);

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
      const role = typeof payload === 'object' && payload?.user?.role ? payload.user.role.toLowerCase() : null;
      if (typeof payload === 'object' && payload?.mustChangePassword) {
        toast('Please update your default password in settings.');
        navigate(role === 'admin' ? '/admin/security' : role ? `/${role}/settings` : '/', { replace: true });
      } else if (role) {
        navigate(`/${role}/dashboard`, { replace: true });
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
      <div className="space-y-1.5">
        <h1 className="font-display text-[30px] font-semibold leading-[1.14] tracking-[-0.025em] text-foreground">
          Sign in
        </h1>
        <p className="text-[14px] text-muted-foreground">
          Enter your institute credentials or launch a demo workspace below.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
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
          <Label htmlFor="username" className="text-[13px] font-medium text-foreground">
            Username
          </Label>
          <Input
            id="username"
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
            <Label htmlFor="password" className="text-[13px] font-medium text-foreground">
              Password
            </Label>
            <Link
              to="/forgot-password"
              className="text-xs font-medium text-primary underline-offset-4 hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Input
              id="password"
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

      <div className="border-t border-border pt-5">
        <div className="mb-2.5 flex items-center justify-between text-xs text-muted-foreground">
          <span className="font-medium text-foreground">Quick demo access</span>
          <span>Single click</span>
        </div>

        <div className="divide-y divide-border rounded-md border border-border bg-background/50">
          {DEMO_ACCOUNTS.map((account) => {
            const Icon = ROLE_ICONS[account.role];
            const isBusy = isLoading && activeDemoId === account.id;
            return (
              <button
                key={account.id}
                type="button"
                disabled={isLoading}
                onClick={() => void handleDemoLogin(account)}
                className="group flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-secondary/70 disabled:opacity-60"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  {isBusy ? (
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin text-muted-foreground" />
                  ) : (
                    <Icon className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" />
                  )}
                  <span className="min-w-0">
                    <span className="text-[13px] font-medium text-foreground">{account.shortName}</span>
                    <span className="mx-1.5 text-muted-foreground/60" aria-hidden="true">·</span>
                    <span className="text-[12px] text-muted-foreground">{account.subtitle}</span>
                  </span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
              </button>
            );
          })}
        </div>
      </div>

      <p className="border-t border-border pt-5 text-center text-[13px] text-muted-foreground">
        Need an official account?{' '}
        <Link
          to="/signup"
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          Request access
        </Link>
      </p>
    </div>
  );
}
