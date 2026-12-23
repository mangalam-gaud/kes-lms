import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, AlertCircle, Loader2 } from 'lucide-react';
import { useAuth } from '../../../hooks/useAuth';
import { loginFormSchema, LoginFormData } from '../../../validators/auth';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, user, isAuthenticated, isLoading } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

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

  const onSubmit = async (data: LoginFormData) => {
    setError(null);
    try {
      const result = await login(data.username, data.password);
      const payload = result.payload as { mustChangePassword?: boolean; user?: { role?: string } } | string;
      if (result.meta.requestStatus === 'rejected') {
        setError(typeof payload === 'string' ? payload : 'Invalid username or password.');
        return;
      }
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
      setError('Unable to sign in right now. Please check your credentials and try again.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1.5 border-b border-border pb-5">
        <h1 className="font-display text-[28px] font-semibold leading-[1.1] tracking-[-0.03em] text-foreground">
          Sign in
        </h1>
        <p className="text-[14px] leading-relaxed text-muted-foreground">
          Enter your authorized college credentials to continue.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-[13px] text-destructive"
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
            placeholder="College ID"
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
              className="text-[12.5px] font-medium text-muted-foreground transition-colors hover:text-foreground"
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
          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary px-5 text-[14px] font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-55"
        >
          {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>{isLoading ? 'Signing in…' : 'Sign in'}</span>
        </button>
      </form>

      <p className="border-t border-border pt-5 text-center text-[13px] text-muted-foreground">
        Need an account?{' '}
        <Link
          to="/signup"
          className="font-medium text-foreground hover:underline underline-offset-4"
        >
          Request access
        </Link>
      </p>
    </div>
  );
}
