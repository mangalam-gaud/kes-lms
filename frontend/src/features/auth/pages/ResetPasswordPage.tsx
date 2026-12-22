import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, AlertCircle, Loader2, Eye, EyeOff } from 'lucide-react';
import { resetPasswordFormSchema, ResetPasswordFormData } from '../../../validators/auth';
import { useResetPasswordMutation } from '../api/authApi';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import toast from 'react-hot-toast';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [resetPassword, { isLoading }] = useResetPasswordMutation();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordFormSchema),
    defaultValues: { token },
  });

  const onSubmit = async (data: ResetPasswordFormData) => {
    setError(null);
    try {
      await resetPassword({ token: data.token, password: data.password }).unwrap();
      setSuccess(true);
      toast.success('Password has been reset successfully');
    } catch (err: unknown) {
      const apiErr = err as { data?: { error?: string } };
      setError(apiErr?.data?.error || 'Failed to reset password. The link may have expired.');
    }
  };

  if (success) {
    return (
      <div className="space-y-6">
        <div className="flex h-11 w-11 items-center justify-center rounded-sm border border-primary/25 bg-primary-soft text-primary">
          <Check className="h-5 w-5" />
        </div>
        <div className="space-y-2 border-b border-foreground/15 pb-5">
          <p className="editorial-kicker text-brass">Updated</p>
          <h1 className="font-display text-[28px] font-medium leading-[1.12] tracking-[-0.02em] text-foreground">
            Password reset <em className="italic font-normal text-primary">complete</em>
          </h1>
          <p className="text-[13.5px] leading-relaxed text-muted-foreground">
            Your password has been updated. Sign in with your new credentials to continue.
          </p>
        </div>
        <Link
          to="/login"
          className="inline-flex h-10 w-full items-center justify-center rounded-sm border border-primary bg-primary px-5 text-[13.5px] font-medium text-primary-foreground transition-opacity hover:opacity-92"
        >
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2 border-b border-foreground/15 pb-5">
        <p className="editorial-kicker flex items-center gap-2 text-brass">
          <span className="inline-block h-px w-5 bg-brass" aria-hidden="true" />
          <span>Credential reset</span>
        </p>
        <h1 className="font-display text-[32px] font-medium leading-[1.08] tracking-[-0.025em] text-foreground">
          Reset <em className="italic font-normal text-primary">password</em>
        </h1>
        <p className="text-[13.5px] leading-relaxed text-muted-foreground">
          Choose a strong password for your KES Shroff account.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-sm border border-destructive/35 bg-destructive/10 px-3.5 py-2.5 text-[13px] text-destructive"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="password" className="editorial-kicker text-muted-foreground">
            New password
          </Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter new password"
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

        <div className="space-y-1.5">
          <Label htmlFor="confirmPassword" className="editorial-kicker text-muted-foreground">
            Confirm password
          </Label>
          <Input
            id="confirmPassword"
            type={showPassword ? 'text' : 'password'}
            placeholder="Confirm new password"
            {...register('confirmPassword')}
          />
          {errors.confirmPassword && (
            <p className="text-xs font-medium text-destructive">{errors.confirmPassword.message}</p>
          )}
        </div>

        <p className="rounded-sm border border-border bg-background/50 px-3 py-2 font-mono text-[11px] leading-relaxed text-muted-foreground">
          Use 8–128 characters with uppercase, lowercase, a number, and a special character.
        </p>
        <input type="hidden" {...register('token')} />

        <button
          type="submit"
          disabled={isLoading}
          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-sm border border-primary bg-primary px-5 text-[13.5px] font-medium text-primary-foreground transition-opacity hover:opacity-92 disabled:opacity-55"
        >
          {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>{isLoading ? 'Resetting…' : 'Reset password'}</span>
        </button>
      </form>

      <div className="border-t border-border pt-5 text-center text-[13px] text-muted-foreground">
        <Link
          to="/login"
          className="font-medium text-primary underline decoration-brass/60 underline-offset-4 transition-colors hover:decoration-brass"
        >
          Back to sign in
        </Link>
      </div>
    </div>
  );
}
