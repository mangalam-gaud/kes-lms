import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useVerifyEmailMutation, useResendVerificationMutation } from '../api/authApi';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../../../components/ui/card';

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
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle>Verifying Email</CardTitle>
          <CardDescription>Please wait while we verify your email address...</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (status === 'success') {
    return (
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle>Email Verified</CardTitle>
          <CardDescription>Your email has been verified successfully.</CardDescription>
        </CardHeader>
        <CardFooter>
          <Button className="w-full" asChild>
            <Link to="/login">Continue to Login</Link>
          </Button>
        </CardFooter>
      </Card>
    );
  }

  if (status === 'error') {
    return (
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle>Verification Failed</CardTitle>
          <CardDescription>
            The verification link is invalid or has expired. Request a new one below.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <Input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
        </CardContent>
        <CardFooter className="flex-col gap-2">
          <Button className="w-full" onClick={handleResend} disabled={!email}>
            {resendSent ? 'Verification Email Sent' : 'Resend Verification'}
          </Button>
          <Button variant="link" size="sm" asChild>
            <Link to="/login">Back to Login</Link>
          </Button>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="text-center">
        <CardTitle>Verify Email</CardTitle>
        <CardDescription>Enter your email to receive a verification link.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <Input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
      </CardContent>
      <CardFooter className="flex-col gap-2">
        <Button className="w-full" onClick={handleResend} disabled={!email}>
          {resendSent ? 'Verification Email Sent' : 'Send Verification'}
        </Button>
        <Button variant="link" size="sm" asChild>
          <Link to="/login">Back to Login</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
