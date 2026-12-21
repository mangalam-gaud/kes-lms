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
        <div className="flex h-11 w-11 items-center justify-center rounded-md border border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]">
          <Check className="h-5 w-5" />
        </div>
        <div className="space-y-2">
          <h1 className="font-serif text-2xl font-medium tracking-[-0.02em] text-[#0E1F3D]">
            Password reset complete
          </h1>
          <p className="text-sm leading-relaxed text-[#5E6573]">
            Your password has been updated. Sign in with your new credentials to continue.
          </p>
        </div>
        <Link
          to="/login"
          className="inline-flex h-11 w-full items-center justify-center rounded-md bg-[#0E1F3D] px-5 text-sm font-medium text-white transition-colors hover:bg-[#1E293B]"
        >
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <div className="space-y-2">
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#1D4ED8]">
          Password update
        </p>
        <h1 className="font-serif text-[30px] font-medium leading-tight tracking-[-0.02em] text-[#0E1F3D]">
          Reset your password
        </h1>
        <p className="text-sm text-[#5E6573]">
          Choose a strong password for your KES LMS account.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-md border border-[#FECDD3] bg-[#FFF1F2] px-4 py-3 text-sm text-[#9F1239]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="password" className="text-sm font-medium text-[#111827]">
            New password
          </Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter new password"
              className="h-11 rounded-md border-[#D4D8DF] bg-white pr-11 text-[#0E1F3D] placeholder:text-[#9CA3AF] focus-visible:border-[#1D4ED8] focus-visible:ring-[#1D4ED8]/20"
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

        <div className="space-y-1.5">
          <Label htmlFor="confirmPassword" className="text-sm font-medium text-[#111827]">
            Confirm password
          </Label>
          <Input
            id="confirmPassword"
            type={showPassword ? 'text' : 'password'}
            placeholder="Confirm new password"
            className="h-11 rounded-md border-[#D4D8DF] bg-white text-[#0E1F3D] placeholder:text-[#9CA3AF] focus-visible:border-[#1D4ED8] focus-visible:ring-[#1D4ED8]/20"
            {...register('confirmPassword')}
          />
          {errors.confirmPassword && (
            <p className="text-xs font-medium text-[#B0183A]">{errors.confirmPassword.message}</p>
          )}
        </div>

        <p className="text-xs text-[#6B7280]">
          Use 8–128 characters with uppercase, lowercase, a number, and a special character.
        </p>
        <input type="hidden" {...register('token')} />

        <button
          type="submit"
          disabled={isLoading}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#0E1F3D] px-5 text-sm font-medium text-white transition-colors hover:bg-[#1E293B] disabled:opacity-60"
        >
          {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>{isLoading ? 'Resetting...' : 'Reset password'}</span>
        </button>
      </form>

      <div className="border-t border-[#E2E5EA] pt-5 text-center text-sm text-[#5E6573]">
        <Link
          to="/login"
          className="font-medium text-[#1D4ED8] transition-opacity hover:opacity-75"
        >
          Back to sign in
        </Link>
      </div>
    </div>
  );
}
