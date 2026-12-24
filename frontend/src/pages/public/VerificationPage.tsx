import { useEffect, useState, FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  Clock3,
  QrCode,
  Search,
  ShieldCheck,
  ShieldX,
} from 'lucide-react';
import BrandLogo from '@/components/common/BrandLogo';
import AppearanceMenu from '@/components/common/AppearanceMenu';
import QrScannerModal, { extractCredentialId } from '@/components/certificates/QrScannerModal';
import { API_BASE_URL } from '@/lib/constants';
import { cn } from '@/lib/utils';

type VerifyStatus = 'valid' | 'revoked' | 'integrity_error' | 'not_found' | 'loading' | 'error';

interface VerifyPayload {
  valid: boolean;
  status: 'valid' | 'revoked' | 'integrity_error' | 'not_found';
  certificate?: {
    id: string;
    holderName: string;
    rollNumber?: string | null;
    issuer: string;
    course: string;
    grade: string;
    completionDate: string;
    issuedAt: string;
    blockIndex: number;
    blockHash: string;
    previousHash: string;
    fingerprint: string;
    revokedAt?: string | null;
    revokedReason?: string | null;
  };
}

const STATUS_META: Record<
  Exclude<VerifyStatus, 'loading' | 'error'>,
  { title: string; detail: string }
> = {
  valid: {
    title: 'Certificate verified',
    detail: 'This credential matches its cryptographic fingerprint and ledger chain.',
  },
  revoked: {
    title: 'Certificate revoked',
    detail: 'The issuing department has marked this certificate as revoked.',
  },
  integrity_error: {
    title: 'Verification failed',
    detail: 'The stored record did not pass cryptographic integrity verification.',
  },
  not_found: {
    title: 'Certificate not found',
    detail: 'No issued credential matches this verification ID.',
  },
};

export default function VerificationPage() {
  const { credentialId = '' } = useParams();
  const navigate = useNavigate();
  const [lookupInput, setLookupInput] = useState(credentialId);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [status, setStatus] = useState<VerifyStatus>(credentialId ? 'loading' : 'not_found');
  const [data, setData] = useState<VerifyPayload | null>(null);

  useEffect(() => {
    setLookupInput(credentialId);
    if (!credentialId) {
      setStatus('not_found');
      setData(null);
      return;
    }

    const controller = new AbortController();
    setStatus('loading');
    setData(null);

    fetch(`${API_BASE_URL}/certificates/verify/${encodeURIComponent(credentialId)}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        const body = (await res.json()) as VerifyPayload;
        if (res.status === 404) {
          setStatus('not_found');
          setData(body);
          return;
        }
        if (!res.ok) {
          setStatus('error');
          return;
        }
        setStatus(body.status);
        setData(body);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setStatus('error');
      });

    return () => controller.abort();
  }, [credentialId]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const id = extractCredentialId(lookupInput);
    if (id) navigate(`/verify/${encodeURIComponent(id)}`);
  };

  const meta =
    status !== 'loading' && status !== 'error' ? STATUS_META[status] : null;

  return (
    <div className="min-h-screen bg-background text-foreground font-sans">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link to="/" className="transition-opacity hover:opacity-80">
            <BrandLogo size="sm" />
          </Link>
          <div className="flex items-center gap-2">
            <AppearanceMenu align="right" compact />
            <Link
              to="/"
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-background px-3.5 text-[12.5px] font-medium text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Portal</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 py-10 sm:px-8 sm:py-14">
        <form onSubmit={handleSearch} className="mb-8 flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={lookupInput}
              onChange={(e) => setLookupInput(e.target.value)}
              placeholder="Enter certificate ID or verification link"
              className="h-10 w-full rounded-lg border border-border bg-card pl-10 pr-4 text-[13.5px] text-foreground placeholder:text-muted-foreground"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setScannerOpen(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-border bg-card px-4 text-[13px] font-medium text-foreground hover:bg-secondary whitespace-nowrap"
            >
              <QrCode className="h-4 w-4 text-brass" />
              <span>Scan QR</span>
            </button>
            <button
              type="submit"
              className="inline-flex h-10 items-center rounded-lg bg-primary px-5 text-[13px] font-semibold text-primary-foreground hover:opacity-90 whitespace-nowrap"
            >
              Verify
            </button>
          </div>
        </form>

        <section
          aria-live="polite"
          className="overflow-hidden rounded-xl border border-border bg-card shadow-app-frame"
        >
          {status === 'loading' ? (
            <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
              <Clock3 className="h-8 w-8 animate-pulse text-brass" />
              <h1 className="text-[19px] font-semibold text-foreground">
                Checking credential ledger...
              </h1>
              <p className="font-mono text-[12px] text-muted-foreground">{credentialId}</p>
            </div>
          ) : status === 'error' ? (
            <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
              <AlertCircle className="h-8 w-8 text-destructive" />
              <h1 className="text-[19px] font-semibold text-foreground">
                Verification service unavailable
              </h1>
              <p className="text-[13.5px] text-muted-foreground">
                Could not reach the verification ledger. Try again shortly.
              </p>
            </div>
          ) : (
            <>
              <div
                className={cn(
                  'border-b border-border px-6 py-6 sm:px-8',
                  status === 'valid'
                    ? 'bg-emerald-500/10'
                    : status === 'revoked'
                    ? 'bg-destructive/10'
                    : 'bg-secondary/60'
                )}
              >
                <div className="flex items-start gap-3.5">
                  {status === 'valid' ? (
                    <BadgeCheck className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  ) : status === 'revoked' ? (
                    <ShieldX className="mt-0.5 h-6 w-6 shrink-0 text-destructive" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-6 w-6 shrink-0 text-muted-foreground" />
                  )}
                  <div>
                    <h1 className="text-[20px] font-semibold text-foreground">{meta?.title}</h1>
                    <p className="mt-1 text-[13.5px] text-muted-foreground">{meta?.detail}</p>
                  </div>
                </div>
              </div>

              {data?.certificate && (
                <div className="divide-y divide-border px-6 py-2 sm:px-8">
                  {[
                    { label: 'Holder', value: data.certificate.holderName },
                    ...(data.certificate.rollNumber
                      ? [{ label: 'Roll Number', value: data.certificate.rollNumber }]
                      : []),
                    { label: 'Course / Programme', value: data.certificate.course },
                    { label: 'Grade', value: data.certificate.grade },
                    { label: 'Completed On', value: data.certificate.completionDate },
                    { label: 'Issued By', value: data.certificate.issuer },
                    {
                      label: 'Issued At',
                      value: new Date(data.certificate.issuedAt).toLocaleDateString(),
                    },
                    { label: 'Credential ID', value: data.certificate.id, mono: true },
                    {
                      label: 'Ledger Block',
                      value: `#${data.certificate.blockIndex} · ${data.certificate.blockHash.slice(0, 24)}...`,
                      mono: true,
                    },
                    ...(data.certificate.revokedReason
                      ? [{ label: 'Revocation Reason', value: data.certificate.revokedReason }]
                      : []),
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <span className="text-[12.5px] font-medium text-muted-foreground">
                        {row.label}
                      </span>
                      <span
                        className={cn(
                          'text-[13.5px] font-medium text-foreground',
                          row.mono && 'font-mono text-[12px]'
                        )}
                      >
                        {row.value}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-2 border-t border-border bg-secondary/40 px-6 py-3.5 text-[12px] text-muted-foreground sm:px-8">
                <ShieldCheck className="h-4 w-4 shrink-0 text-brass" />
                <span>
                  Verified against K.E.S. Shroff College&apos;s cryptographic certificate chain.
                </span>
              </div>
            </>
          )}
        </section>
      </main>

      <QrScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onDetected={(id) => {
          setScannerOpen(false);
          navigate(`/verify/${encodeURIComponent(id)}`);
        }}
      />
    </div>
  );
}
