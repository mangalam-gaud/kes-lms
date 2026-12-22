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
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
        <h1 className="font-display text-2xl font-medium tracking-[-0.02em] text-foreground">
          Verifying email
        </h1>
        <p className="text-sm text-muted-foreground">
          Please wait while we confirm your email address.
        </p>
      </div>
    );
  }

  if (status === 'success') {
    return (
      <div className="space-y-6">
        <div className="flex h-11 w-11 items-center justify-center rounded-md border border-primary/25 bg-primary-soft text-primary">
          <Check className="h-5 w-5" />
        </div>
        <div className="space-y-2">
          <h1 className="font-display text-2xl font-medium tracking-[-0.02em] text-foreground">
            Email verified
          </h1>
          <p className="text-sm text-muted-foreground">
            Your email address has been confirmed successfully.
          </p>
        </div>
        <Link
          to="/login"
          className="inline-flex h-10 w-full items-center justify-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
        >
          Continue to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="font-display text-[32px] font-medium leading-[1.12] tracking-[-0.02em] text-foreground">
          {status === 'error' ? 'Verification failed' : 'Verify your email'}
        </h1>
        <p className="text-sm text-muted-foreground">
          {status === 'error'
            ? 'The verification link is invalid or expired. Enter your email to request a new link.'
            : 'Enter your email address to receive a new verification link.'}
        </p>
      </div>

      {status === 'error' && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-md border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Please request a fresh verification email below.</span>
        </div>
      )}

      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="verify-email" className="text-[13px] font-medium text-foreground">
            Email address
          </Label>
          <Input
            id="verify-email"
            type="email"
            placeholder="name@kesshroffcollege.edu"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <button
          type="button"
          onClick={handleResend}
          disabled={!email}
          className="inline-flex h-10 w-full items-center justify-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {resendSent ? 'Verification email sent' : 'Send verification link'}
        </button>
      </div>

      <div className="border-t border-border pt-5 text-center text-[13px] text-muted-foreground">
        <Link to="/login" className="font-medium text-primary underline-offset-4 hover:underline">
          Back to sign in
        </Link>
      </div>
    </div>
  );
}
