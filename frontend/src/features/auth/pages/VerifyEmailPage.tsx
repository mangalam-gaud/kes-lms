import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check, AlertCircle, Loader2 } from 'lucide-react';
import { useVerifyEmailMutation, useResendVerificationMutation } from '../api/authApi';
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [verifyEmail] = useVerifyEmailMutation();
  const [resendVerification] = useResendVerificationMutation();
  const [status, setStatus] = useState<'verifying' | 'success' | 'error' | 'idle'>('idle');
  const [email, setEmail] = useState('');
  const [resendSent, setResendSent] = useState(false);

  useEffect(() => {
    if (token) {
      setStatus('verifying');
      verifyEmail({ token })
        .unwrap()
        .then(() => setStatus('success'))
        .catch(() => setStatus('error'));
    }
  }, [token, verifyEmail]);

  const handleResend = async () => {
    try {
      await resendVerification({ email }).unwrap();
      setResendSent(true);
    } catch {
      setResendSent(true);
    }
  };

  if (status === 'verifying') {
    return (
      <div className="space-y-4">
        <Loader2 className="h-7 w-7 animate-spin text-[#1D4ED8]" />
        <h1 className="font-serif text-2xl font-medium tracking-[-0.02em] text-[#0E1F3D]">
          Verifying email
        </h1>
        <p className="text-sm text-[#5E6573]">
          Please wait while we confirm your email address.
        </p>
      </div>
    );
  }

  if (status === 'success') {
    return (
      <div className="space-y-6">
        <div className="flex h-11 w-11 items-center justify-center rounded-md border border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]">
          <Check className="h-5 w-5" />
        </div>
        <div className="space-y-2">
          <h1 className="font-serif text-2xl font-medium tracking-[-0.02em] text-[#0E1F3D]">
            Email verified
          </h1>
          <p className="text-sm text-[#5E6573]">
            Your email address has been confirmed successfully.
          </p>
        </div>
        <Link
          to="/login"
          className="inline-flex h-11 w-full items-center justify-center rounded-md bg-[#0E1F3D] px-5 text-sm font-medium text-white transition-colors hover:bg-[#1E293B]"
        >
          Continue to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <div className="space-y-2">
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#1D4ED8]">
          Email confirmation
        </p>
        <h1 className="font-serif text-[30px] font-medium leading-tight tracking-[-0.02em] text-[#0E1F3D]">
          {status === 'error' ? 'Verification failed' : 'Verify your email'}
        </h1>
        <p className="text-sm text-[#5E6573]">
          {status === 'error'
            ? 'The verification link is invalid or expired. Enter your email to request a new link.'
            : 'Enter your email address to receive a new verification link.'}
        </p>
      </div>

      {status === 'error' && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-md border border-[#FECDD3] bg-[#FFF1F2] px-4 py-3 text-sm text-[#9F1239]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Please request a fresh verification email below.</span>
        </div>
      )}

      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="verify-email" className="text-sm font-medium text-[#111827]">
            Email address
          </Label>
          <Input
            id="verify-email"
            type="email"
            placeholder="name@kesshroffcollege.edu"
            className="h-11 rounded-md border-[#D4D8DF] bg-white text-[#0E1F3D] placeholder:text-[#9CA3AF] focus-visible:border-[#1D4ED8] focus-visible:ring-[#1D4ED8]/20"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <button
          type="button"
          onClick={handleResend}
          disabled={!email}
          className="inline-flex h-11 w-full items-center justify-center rounded-md bg-[#0E1F3D] px-5 text-sm font-medium text-white transition-colors hover:bg-[#1E293B] disabled:opacity-50"
        >
          {resendSent ? 'Verification email sent' : 'Send verification link'}
        </button>
      </div>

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
