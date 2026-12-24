import { useState, useEffect, type FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, AlertCircle, Loader2, ShieldCheck, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../../hooks/useAuth';
import { loginFormSchema, LoginFormData } from '../../../validators/auth';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, verifyTwoFactor, user, isAuthenticated, isLoading } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [challengeUser, setChallengeUser] = useState<string | null>(null);
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [useRecovery, setUseRecovery] = useState(false);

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

  const finishRedirect = (payload: { mustChangePassword?: boolean; user?: { role?: string }; usedRecoveryCode?: boolean }) => {
    const role = payload?.user?.role ? payload.user.role.toLowerCase() : null;
    if (payload?.usedRecoveryCode) {
      toast('Signed in with a backup recovery code. Consider regenerating codes.');
    }
    if (payload?.mustChangePassword) {
      toast('Please update your default password in settings.');
      navigate(role === 'admin' ? '/admin/security' : role ? `/${role}/settings` : '/', { replace: true });
    } else if (role) {
      navigate(`/${role}/dashboard`, { replace: true });
    } else {
      navigate('/', { replace: true });
    }
  };

  const onSubmit = async (data: LoginFormData) => {
    setError(null);
    try {
      const result = await login(data.username, data.password);
      const payload = result.payload as {
        requiresTwoFactor?: boolean;
        challengeToken?: string;
        userHint?: { username: string };
        mustChangePassword?: boolean;
        user?: { role?: string };
      } | string;

      if (result.meta.requestStatus === 'rejected') {
        setError(typeof payload === 'string' ? payload : 'Invalid username or password.');
        return;
      }

      if (typeof payload === 'object' && payload?.requiresTwoFactor && payload?.challengeToken) {
        setChallengeToken(payload.challengeToken);
        setChallengeUser(payload.userHint?.username || data.username);
        setTwoFactorCode('');
        setUseRecovery(false);
        return;
      }

      if (typeof payload === 'object') {
        finishRedirect(payload);
      }
    } catch {
      setError('Unable to sign in right now. Please check your credentials and try again.');
    }
  };

  const onSubmitTwoFactor = async (e: FormEvent) => {
    e.preventDefault();
    if (!challengeToken || !twoFactorCode.trim()) {
      setError(useRecovery ? 'Enter your backup recovery code.' : 'Enter the 6-digit code from your authenticator app.');
      return;
    }
    setError(null);
    try {
      const result = await verifyTwoFactor(challengeToken, twoFactorCode.trim());
      const payload = result.payload as {
        mustChangePassword?: boolean;
        usedRecoveryCode?: boolean;
        user?: { role?: string };
      } | string;
      if (result.meta.requestStatus === 'rejected') {
        const msg = typeof payload === 'string' ? payload : 'Invalid verification code.';
        setError(msg);
        if (msg.toLowerCase().includes('sign in again') || msg.toLowerCase().includes('expired')) {
          setChallengeToken(null);
          setTwoFactorCode('');
        }
        return;
      }
      if (typeof payload === 'object') {
        finishRedirect(payload);
      }
    } catch {
      setError('Unable to verify code right now. Please try again.');
    }
  };

  if (challengeToken) {
    return (
      <div className="space-y-6">
        <div className="space-y-1.5 border-b border-border pb-5">
          <div className="flex items-center gap-2 text-primary">
            <ShieldCheck className="h-5 w-5" />
            <span className="font-mono text-[11px] uppercase tracking-[0.12em]">Two-Factor Check</span>
          </div>
          <h1 className="font-display text-[28px] font-semibold leading-[1.1] tracking-[-0.03em] text-foreground">
            Verify your identity
          </h1>
          <p className="text-[14px] leading-relaxed text-muted-foreground">
            {useRecovery
              ? `Enter a single-use backup recovery code for ${challengeUser || 'your account'}.`
              : `Enter the 6-digit code from your authenticator app for ${challengeUser || 'your account'}.`}
          </p>
        </div>

        <form onSubmit={onSubmitTwoFactor} className="space-y-4" noValidate>
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-sm border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-[13px] text-destructive"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="totp-code" className="text-[13px] font-medium text-foreground">
              {useRecovery ? 'Recovery code' : 'Authentication code'}
            </Label>
            <Input
              id="totp-code"
              autoFocus
              inputMode={useRecovery ? 'text' : 'numeric'}
              autoComplete="one-time-code"
              maxLength={useRecovery ? 12 : 6}
              placeholder={useRecovery ? 'XXXX-XXXX' : '000000'}
              value={twoFactorCode}
              onChange={(e) =>
                setTwoFactorCode(
                  useRecovery
                    ? e.target.value.toUpperCase()
                    : e.target.value.replace(/\D/g, '').slice(0, 6)
                )
              }
              className={useRecovery ? 'font-mono text-[15px] tracking-[0.12em]' : 'font-mono text-[18px] tracking-[0.35em]'}
            />
          </div>

          <button
            type="submit"
            disabled={isLoading || (!useRecovery && twoFactorCode.length !== 6)}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-sm bg-primary px-5 text-[14px] font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-55"
          >
            {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{isLoading ? 'Verifying…' : 'Verify & sign in'}</span>
          </button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-[13px]">
          <button
            type="button"
            onClick={() => {
              setUseRecovery((prev) => !prev);
              setTwoFactorCode('');
              setError(null);
            }}
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            {useRecovery ? 'Use authenticator app code' : 'Use a recovery code'}
          </button>
          <button
            type="button"
            onClick={() => {
              setChallengeToken(null);
              setTwoFactorCode('');
              setError(null);
            }}
            className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to sign in</span>
          </button>
        </div>
      </div>
    );
  }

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
            className="flex items-start gap-2.5 rounded-sm border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-[13px] text-destructive"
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
          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-sm bg-primary px-5 text-[14px] font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-55"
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
