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
        <Loader2 className="h-6 w-6 animate-spin text-brass" />
        <p className="editorial-kicker text-brass">Confirming</p>
        <h1 className="font-display text-[28px] font-medium tracking-[-0.02em] text-foreground">
          Verifying <em className="italic font-normal text-primary">email</em>
        </h1>
        <p className="text-[13.5px] text-muted-foreground">
          Please wait while we confirm your institute email address.
        </p>
      </div>
    );
  }

  if (status === 'success') {
    return (
      <div className="space-y-6">
        <div className="flex h-11 w-11 items-center justify-center rounded-sm border border-primary/25 bg-primary-soft text-primary">
          <Check className="h-5 w-5" />
        </div>
        <div className="space-y-2 border-b border-foreground/15 pb-5">
          <p className="editorial-kicker text-brass">Confirmed</p>
          <h1 className="font-display text-[28px] font-medium tracking-[-0.02em] text-foreground">
            Email <em className="italic font-normal text-primary">verified</em>
          </h1>
          <p className="text-[13.5px] text-muted-foreground">
            Your email address has been confirmed successfully.
          </p>
        </div>
        <Link
          to="/login"
          className="inline-flex h-10 w-full items-center justify-center rounded-sm border border-primary bg-primary px-5 text-[13.5px] font-medium text-primary-foreground transition-opacity hover:opacity-92"
        >
          Continue to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2 border-b border-foreground/15 pb-5">
        <p className="editorial-kicker flex items-center gap-2 text-brass">
          <span className="inline-block h-px w-5 bg-brass" aria-hidden="true" />
          <span>Identity confirmation</span>
        </p>
        <h1 className="font-display text-[32px] font-medium leading-[1.08] tracking-[-0.025em] text-foreground">
          {status === 'error' ? (
            <>Verification <em className="italic font-normal text-oxblood-600 dark:text-oxblood-300">failed</em></>
          ) : (
            <>Verify your <em className="italic font-normal text-primary">email</em></>
          )}
        </h1>
        <p className="text-[13.5px] leading-relaxed text-muted-foreground">
          {status === 'error'
            ? 'The verification link is invalid or expired. Enter your email to request a new link.'
            : 'Enter your email address to receive a new verification link.'}
        </p>
      </div>

      {status === 'error' && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-sm border border-destructive/35 bg-destructive/10 px-3.5 py-2.5 text-[13px] text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Please request a fresh verification email below.</span>
        </div>
      )}

      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="verify-email" className="editorial-kicker text-muted-foreground">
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
          className="inline-flex h-10 w-full items-center justify-center rounded-sm border border-primary bg-primary px-5 text-[13.5px] font-medium text-primary-foreground transition-opacity hover:opacity-92 disabled:opacity-50"
        >
          {resendSent ? 'Verification email sent' : 'Send verification link'}
        </button>
      </div>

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
