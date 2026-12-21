import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Check, AlertCircle, Loader2 } from 'lucide-react';
import { forgotPasswordFormSchema, ForgotPasswordFormData } from '../../../validators/auth';
import { authService } from '../../../services/auth';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';

export default function ForgotPasswordPage() {
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordFormSchema),
  });

  const onSubmit = async (data: ForgotPasswordFormData) => {
    setError(null);
    try {
      await authService.forgotPassword(data.email);
      setSubmitted(true);
    } catch {
      setError('Failed to send reset email. Please try again.');
    }
  };

  if (submitted) {
    return (
      <div className="space-y-6">
        <div className="flex h-11 w-11 items-center justify-center rounded-md border border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]">
          <Check className="h-5 w-5" />
        </div>
        <div className="space-y-2">
          <h1 className="font-serif text-2xl font-medium tracking-[-0.02em] text-[#0E1F3D]">
            Check your email
          </h1>
          <p className="text-sm leading-relaxed text-[#5E6573]">
            If an account matching that email exists, we have sent a password reset link.
          </p>
        </div>
        <Link
          to="/login"
          className="inline-flex h-11 w-full items-center justify-center rounded-md bg-[#0E1F3D] px-5 text-sm font-medium text-white transition-colors hover:bg-[#1E293B]"
        >
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <div className="space-y-2">
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#1D4ED8]">
          Account recovery
        </p>
        <h1 className="font-serif text-[30px] font-medium leading-tight tracking-[-0.02em] text-[#0E1F3D]">
          Forgot password
        </h1>
        <p className="text-sm text-[#5E6573]">
          Enter your institute email address and we will send you a reset link.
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
          <Label htmlFor="email" className="text-sm font-medium text-[#111827]">
            Email address
          </Label>
          <Input
            id="email"
            type="email"
            placeholder="name@kesshroffcollege.edu"
            className="h-11 rounded-md border-[#D4D8DF] bg-white text-[#0E1F3D] placeholder:text-[#9CA3AF] focus-visible:border-[#1D4ED8] focus-visible:ring-[#1D4ED8]/20"
            {...register('email')}
          />
          {errors.email && (
            <p className="text-xs font-medium text-[#B0183A]">{errors.email.message}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#0E1F3D] px-5 text-sm font-medium text-white transition-colors hover:bg-[#1E293B] disabled:opacity-60"
        >
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>{isSubmitting ? 'Sending...' : 'Send reset link'}</span>
        </button>
      </form>

      <div className="border-t border-[#E2E5EA] pt-5 text-center text-sm text-[#5E6573]">
        Remembered your password?{' '}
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
