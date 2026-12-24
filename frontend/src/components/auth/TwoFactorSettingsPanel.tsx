import { useState, useEffect, useCallback, type FormEvent } from 'react';
import QRCode from 'qrcode';
import toast from 'react-hot-toast';
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Download,
  KeyRound,
  Loader2,
  RefreshCw,
  ShieldCheck,
  ShieldOff,
} from 'lucide-react';
import { authService } from '@/services/auth';
import { useAuth } from '@/hooks/useAuth';
import type { TwoFactorSetupData, TwoFactorStatus } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatDate } from '@/lib/utils';

type PanelMode = 'idle' | 'setup' | 'recovery' | 'disable' | 'regenerate';

function groupSecret(secret: string): string {
  return secret.match(/.{1,4}/g)?.join(' ') || secret;
}

function getApiError(err: unknown, fallback: string): string {
  const e = err as { response?: { data?: { message?: string; error?: string } } };
  return e?.response?.data?.message || e?.response?.data?.error || fallback;
}

export default function TwoFactorSettingsPanel() {
  const { fetchMe } = useAuth();
  const [status, setStatus] = useState<TwoFactorStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<PanelMode>('idle');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [setupData, setSetupData] = useState<TwoFactorSetupData | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [verifyCode, setVerifyCode] = useState('');

  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [codesAcknowledged, setCodesAcknowledged] = useState(false);

  const [password, setPassword] = useState('');
  const [actionCode, setActionCode] = useState('');

  const loadStatus = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authService.getTwoFactorStatus();
      if (res.data) setStatus(res.data);
    } catch (err) {
      setError(getApiError(err, 'Unable to load two-factor authentication status.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const resetForms = () => {
    setError(null);
    setVerifyCode('');
    setPassword('');
    setActionCode('');
    setSetupData(null);
    setQrDataUrl(null);
  };

  const handleStartSetup = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await authService.setupTwoFactor();
      if (!res.data) throw new Error('Setup failed');
      setSetupData(res.data);
      const dataUrl = await QRCode.toDataURL(res.data.otpauthUri, {
        width: 220,
        margin: 2,
        errorCorrectionLevel: 'M',
      });
      setQrDataUrl(dataUrl);
      setVerifyCode('');
      setMode('setup');
    } catch (err) {
      setError(getApiError(err, 'Could not start two-factor authentication setup.'));
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmSetup = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(verifyCode.trim())) {
      setError('Enter the 6-digit code shown in your authenticator app.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await authService.verifyTwoFactorSetup(verifyCode.trim());
      setRecoveryCodes(res.data?.recoveryCodes || []);
      setCodesAcknowledged(false);
      setMode('recovery');
      await Promise.all([loadStatus(), fetchMe()]);
      toast.success('Two-factor authentication enabled');
    } catch (err) {
      setError(getApiError(err, 'Invalid verification code.'));
    } finally {
      setBusy(false);
    }
  };

  const handleDisable = async (e: FormEvent) => {
    e.preventDefault();
    if (!password || !actionCode.trim()) {
      setError('Enter your current password and a verification or recovery code.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await authService.disableTwoFactor(password, actionCode.trim());
      resetForms();
      setMode('idle');
      await Promise.all([loadStatus(), fetchMe()]);
      toast.success('Two-factor authentication disabled');
    } catch (err) {
      setError(getApiError(err, 'Could not disable two-factor authentication.'));
    } finally {
      setBusy(false);
    }
  };

  const handleRegenerate = async (e: FormEvent) => {
    e.preventDefault();
    if (!password || !/^\d{6}$/.test(actionCode.trim())) {
      setError('Enter your current password and a 6-digit authenticator code.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await authService.regenerateRecoveryCodes(password, actionCode.trim());
      setRecoveryCodes(res.data?.recoveryCodes || []);
      setCodesAcknowledged(false);
      setPassword('');
      setActionCode('');
      setMode('recovery');
      await loadStatus();
      toast.success('New backup recovery codes generated');
    } catch (err) {
      setError(getApiError(err, 'Could not regenerate recovery codes.'));
    } finally {
      setBusy(false);
    }
  };

  const handleCopyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} copied`);
    } catch {
      toast.error('Clipboard permission denied');
    }
  };

  const handleDownloadCodes = () => {
    const content = [
      'KES Shroff College LMS — Two-Factor Recovery Codes',
      `Generated: ${new Date().toISOString()}`,
      '',
      'Each code can be used once to sign in if you lose access to your authenticator app.',
      'Store these codes in a safe place.',
      '',
      ...recoveryCodes,
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'kes-lms-2fa-recovery-codes.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const enabled = Boolean(status?.enabled);
  const lowCodes = enabled && (status?.recoveryCodesRemaining ?? 0) <= 3;

  return (
    <Card className="border-border bg-card">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" />
            <CardTitle className="text-[17px]">Two-Factor Authentication (TOTP)</CardTitle>
            {!loading && (
              <Badge variant={enabled ? 'success' : 'secondary'}>
                {enabled ? 'Enabled' : 'Disabled'}
              </Badge>
            )}
          </div>
          <p className="text-[13.5px] text-muted-foreground">
            Protect your account with a time-based 6-digit code from Google Authenticator, Authy, 1Password, or Microsoft Authenticator.
          </p>
        </div>

        {!loading && mode === 'idle' && !enabled && (
          <Button onClick={() => void handleStartSetup()} disabled={busy} className="shrink-0">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Enable 2FA</span>
          </Button>
        )}
      </CardHeader>

      <CardContent className="space-y-4">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-sm border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-[13px] text-destructive"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading && (
          <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Checking authentication status…</span>
          </div>
        )}

        {!loading && mode === 'idle' && enabled && (
          <div className="space-y-4">
            <div className="grid gap-4 border-y border-border py-4 sm:grid-cols-2">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
                  Enabled on
                </p>
                <p className="mt-1 text-[14px] font-medium text-foreground">
                  {status?.enabledAt ? formatDate(status.enabledAt) : 'Active'}
                </p>
              </div>
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
                  Recovery codes remaining
                </p>
                <p className="mt-1 font-mono text-[14px] font-medium tabular-nums text-foreground">
                  {status?.recoveryCodesRemaining ?? 0} of 10
                  {lowCodes && (
                    <span className="ml-2 font-sans text-[12px] text-destructive">
                      Running low — regenerate soon
                    </span>
                  )}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Button
                variant="outline"
                onClick={() => {
                  resetForms();
                  setMode('regenerate');
                }}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Regenerate recovery codes</span>
              </Button>
              <Button
                variant="outline"
                className="border-destructive/35 text-destructive hover:bg-destructive/10"
                onClick={() => {
                  resetForms();
                  setMode('disable');
                }}
              >
                <ShieldOff className="h-3.5 w-3.5" />
                <span>Disable 2FA</span>
              </Button>
            </div>
          </div>
        )}

        {mode === 'setup' && setupData && (
          <div className="space-y-5 border-t border-border pt-5">
            <div className="grid gap-6 md:grid-cols-[auto_1fr] md:items-start">
              <div className="flex flex-col items-center gap-2 rounded-sm border border-border bg-card p-3">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt="Scan this QR code with your authenticator app"
                    width={196}
                    height={196}
                    className="h-[196px] w-[196px] rounded-sm"
                  />
                ) : (
                  <div className="flex h-[196px] w-[196px] items-center justify-center bg-secondary text-xs text-muted-foreground">
                    Generating QR…
                  </div>
                )}
                <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted-foreground">
                  Offline QR · Private
                </span>
              </div>

              <div className="space-y-4">
                <div className="space-y-1">
                  <p className="text-[13.5px] font-medium text-foreground">
                    1. Scan the QR code or enter the setup key manually
                  </p>
                  <p className="text-[12.5px] text-muted-foreground">
                    Account: <span className="font-mono text-foreground">{setupData.accountName}</span>
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-sm border border-border bg-secondary/50 px-3 py-2">
                  <code className="break-all font-mono text-[13px] tracking-wider text-foreground">
                    {groupSecret(setupData.secret)}
                  </code>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => void handleCopyText(setupData.secret, 'Setup key')}
                    aria-label="Copy setup key"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                </div>

                <form onSubmit={handleConfirmSetup} className="space-y-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="totp-setup-code">2. Enter the 6-digit verification code</Label>
                    <Input
                      id="totp-setup-code"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      placeholder="000000"
                      value={verifyCode}
                      onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      className="max-w-[180px] font-mono text-[16px] tracking-[0.28em]"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button type="submit" disabled={busy || verifyCode.length !== 6}>
                      {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                      <span>Verify &amp; enable 2FA</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        resetForms();
                        setMode('idle');
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {mode === 'recovery' && (
          <div className="space-y-4 border-t border-border pt-5">
            <div className="flex items-start gap-2.5 rounded-sm border border-primary/25 bg-primary-soft px-3.5 py-3 text-[13px] text-primary-soft-foreground">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-medium">Save your backup recovery codes now</p>
                <p className="mt-0.5 opacity-85">
                  Each code works once if you lose your authenticator device. For your security, these codes will not be shown again.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 rounded-sm border border-border bg-secondary/40 p-4 sm:grid-cols-5">
              {recoveryCodes.map((code) => (
                <code
                  key={code}
                  className="rounded-sm border border-border bg-card px-2 py-1.5 text-center font-mono text-[12.5px] font-medium tabular-nums text-foreground"
                >
                  {code}
                </code>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => void handleCopyText(recoveryCodes.join('\n'), 'Recovery codes')}
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Copy all</span>
              </Button>
              <Button type="button" variant="outline" onClick={handleDownloadCodes}>
                <Download className="h-3.5 w-3.5" />
                <span>Download .txt</span>
              </Button>
            </div>

            <label className="flex items-center gap-2 text-[13px] text-foreground">
              <input
                type="checkbox"
                checked={codesAcknowledged}
                onChange={(e) => setCodesAcknowledged(e.target.checked)}
                className="h-4 w-4 rounded-sm border-border"
              />
              <span>I have stored these recovery codes in a safe place</span>
            </label>

            <Button
              type="button"
              disabled={!codesAcknowledged}
              onClick={() => {
                setRecoveryCodes([]);
                setCodesAcknowledged(false);
                resetForms();
                setMode('idle');
              }}
            >
              Done
            </Button>
          </div>
        )}

        {(mode === 'disable' || mode === 'regenerate') && (
          <form
            onSubmit={mode === 'disable' ? handleDisable : handleRegenerate}
            className="space-y-4 border-t border-border pt-5"
          >
            <div className="flex items-center gap-2 text-[13.5px] font-medium text-foreground">
              <KeyRound className="h-4 w-4 text-primary" />
              <span>
                {mode === 'disable'
                  ? 'Confirm password and code to disable 2FA'
                  : 'Confirm password and 6-digit code to regenerate recovery codes'}
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="totp-confirm-password">Current password</Label>
                <Input
                  id="totp-confirm-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="totp-confirm-code">
                  {mode === 'disable' ? 'Authenticator or recovery code' : '6-digit authenticator code'}
                </Label>
                <Input
                  id="totp-confirm-code"
                  value={actionCode}
                  onChange={(e) => setActionCode(e.target.value.trim())}
                  placeholder={mode === 'disable' ? '123456 or XXXX-XXXX' : '123456'}
                  className="font-mono"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="submit"
                variant={mode === 'disable' ? 'destructive' : 'default'}
                disabled={busy}
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{mode === 'disable' ? 'Confirm disable 2FA' : 'Generate new codes'}</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  resetForms();
                  setMode('idle');
                }}
              >
                Cancel
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
