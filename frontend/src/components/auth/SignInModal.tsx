import { useState, useEffect, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { X, Eye, EyeOff, AlertCircle, Loader2, ShieldCheck, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '@/hooks/useAuth';
import { loginFormSchema, LoginFormData } from '@/validators/auth';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import BrandLogo from '@/components/common/BrandLogo';

interface SignInModalProps {
  open: boolean;
  onClose: () => void;
}

export default function SignInModal({ open, onClose }: SignInModalProps) {
  const navigate = useNavigate();
  const { login, verifyTwoFactor, isLoading } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [challengeUser, setChallengeUser] = useState<string | null>(null);
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [useRecovery, setUseRecovery] = useState(false);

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
    setChallengeToken(null);
    setTwoFactorCode('');
    setUseRecovery(false);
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

  const finishRedirect = (payload: { mustChangePassword?: boolean; user?: { role?: string }; usedRecoveryCode?: boolean }) => {
    reset();
    setChallengeToken(null);
    setTwoFactorCode('');
    onClose();
    if (payload?.usedRecoveryCode) {
      toast('Signed in with a backup recovery code. Consider regenerating codes.');
    }
    const role = payload?.user?.role ? payload.user.role.toLowerCase() : null;
    if (payload?.mustChangePassword) {
      navigate(role === 'admin' ? '/admin/security' : role ? `/${role}/settings` : '/', { replace: true });
    } else if (role) {
      navigate(`/${role}/dashboard`, { replace: true });
    } else {
      navigate('/login', { replace: true });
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
      setError('Unable to sign in right now. Please check your details and try again.');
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="signin-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d1210]/70 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-fade-up relative max-h-[calc(100dvh-2rem)] w-full max-w-[430px] overflow-y-auto rounded-[24px] border border-border bg-card p-6 shadow-[0_24px_60px_-20px_rgba(3,46,28,0.4)] sm:p-7">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in dialog"
          className="absolute right-5 top-5 flex h-8 w-8 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="space-y-4 border-b border-border pb-5">
          <BrandLogo size="sm" />
          <div className="space-y-1">
            <h2
              id="signin-modal-title"
              className="flex items-center gap-2 font-display text-[22px] font-semibold leading-tight tracking-[-0.025em] text-foreground"
            >
              {challengeToken && <ShieldCheck className="h-5 w-5 text-primary" />}
              <span>{challengeToken ? 'Verify your identity' : 'Sign in'}</span>
            </h2>
            <p className="text-[13.5px] text-muted-foreground">
              {challengeToken
                ? useRecovery
                  ? `Enter a backup recovery code for ${challengeUser || 'your account'}.`
                  : `Enter the 6-digit authenticator code for ${challengeUser || 'your account'}.`
                : 'Enter your authorized college credentials.'}
            </p>
          </div>
        </div>

        {challengeToken ? (
          <div className="mt-5 space-y-4">
            <form onSubmit={onSubmitTwoFactor} className="space-y-4" noValidate>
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
                <Label htmlFor="modal-totp-code" className="text-[13px] font-medium text-foreground">
                  {useRecovery ? 'Recovery code' : 'Authentication code'}
                </Label>
                <Input
                  id="modal-totp-code"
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
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary px-5 text-[14px] font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-55"
              >
                {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{isLoading ? 'Verifying…' : 'Verify & sign in'}</span>
              </button>
            </form>

            <div className="flex items-center justify-between border-t border-border pt-4 text-[12.5px]">
              <button
                type="button"
                onClick={() => {
                  setUseRecovery((prev) => !prev);
                  setTwoFactorCode('');
                  setError(null);
                }}
                className="font-medium text-foreground hover:underline underline-offset-4"
              >
                {useRecovery ? 'Use authenticator code' : 'Use recovery code'}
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
                <span>Back</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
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
                <Label htmlFor="modal-username" className="text-[13px] font-medium text-foreground">
                  Username
                </Label>
                <Input
                  id="modal-username"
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
                  <Label htmlFor="modal-password" className="text-[13px] font-medium text-foreground">
                    Password
                  </Label>
                  <Link
                    to="/forgot-password"
                    onClick={onClose}
                    className="text-[12.5px] font-medium text-muted-foreground transition-colors hover:text-foreground"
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
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary px-5 text-[14px] font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-55"
              >
                {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{isLoading ? 'Signing in…' : 'Sign in'}</span>
              </button>
            </form>

            <p className="mt-5 border-t border-border pt-4 text-center text-[13px] text-muted-foreground">
              Need an account?{' '}
              <Link
                to="/signup"
                onClick={onClose}
                className="font-medium text-foreground hover:underline underline-offset-4"
              >
                Request access
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
