import { useEffect, useState, FormEvent } from 'react';
import { Link } from 'react-router-dom';
import QRCode from 'qrcode';
import toast from 'react-hot-toast';
import {
  Award,
  CheckCircle2,
  Download,
  ExternalLink,
  FileUp,
  Plus,
  QrCode,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import api from '@/services/api';
import { useAuth } from '@/hooks/useAuth';
import { DashboardHero, PanelCard } from '@/components/dashboard/DashboardPrimitives';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface CertificateTemplate {
  id: string;
  name: string;
  courseName: string;
  mimeType: string;
  createdAt: string;
}

interface CertificateRecord {
  id: string;
  credentialId: string;
  studentName: string;
  rollNumber?: string | null;
  courseName: string;
  grade: string;
  issuerName: string;
  completionDate: string;
  issuedAt: string;
  status: 'ISSUED' | 'REVOKED';
  blockIndex: number;
  blockHash: string;
}

export default function CertificatesPage() {
  const { user } = useAuth();
  const isStaff = user?.role === 'TEACHER' || user?.role === 'ADMIN';

  const [templates, setTemplates] = useState<CertificateTemplate[]>([]);
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Template upload form
  const [tplName, setTplName] = useState('');
  const [tplCourse, setTplCourse] = useState('');
  const [tplFile, setTplFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  // Issue certificate form
  const [templateId, setTemplateId] = useState('');
  const [studentName, setStudentName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [courseName, setCourseName] = useState('');
  const [grade, setGrade] = useState('A+');
  const [completionDate, setCompletionDate] = useState(
    () => new Date().toISOString().slice(0, 10)
  );
  const [issuing, setIssuing] = useState(false);

  // QR preview modal
  const [qrModal, setQrModal] = useState<{ cert: CertificateRecord; dataUrl: string } | null>(
    null
  );

  const loadData = async () => {
    setLoading(true);
    try {
      if (isStaff) {
        const [tplRes, certRes] = await Promise.all([
          api.get('/certificates/templates'),
          api.get('/certificates'),
        ]);
        setTemplates(tplRes.data.templates || []);
        setCertificates(certRes.data.certificates || []);
      } else {
        const certRes = await api.get('/certificates/my');
        setCertificates(certRes.data.certificates || []);
      }
    } catch {
      toast.error('Failed to load certificates');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [isStaff]);

  const handleTemplateUpload = async (e: FormEvent) => {
    e.preventDefault();
    if (!tplFile) {
      toast.error('Select a PDF, PNG, or JPG certificate format file');
      return;
    }
    setUploading(true);
    try {
      const form = new FormData();
      form.append('template', tplFile);
      form.append('name', tplName);
      form.append('courseName', tplCourse);
      await api.post('/certificates/templates', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Certificate format uploaded');
      setTplName('');
      setTplCourse('');
      setTplFile(null);
      await loadData();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Template upload failed';
      toast.error(msg);
    } finally {
      setUploading(false);
    }
  };

  const handleIssue = async (e: FormEvent) => {
    e.preventDefault();
    setIssuing(true);
    try {
      await api.post('/certificates/issue', {
        templateId: templateId || null,
        studentName,
        rollNumber: rollNumber || null,
        courseName,
        grade,
        completionDate,
      });
      toast.success('Certificate issued & recorded on ledger');
      setStudentName('');
      setRollNumber('');
      await loadData();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Could not issue certificate';
      toast.error(msg);
    } finally {
      setIssuing(false);
    }
  };

  const handleDeleteTemplate = async (id: string) => {
    try {
      await api.delete(`/certificates/templates/${id}`);
      toast.success('Template removed');
      await loadData();
    } catch {
      toast.error('Failed to remove template');
    }
  };

  const handleRevoke = async (id: string) => {
    try {
      await api.patch(`/certificates/${id}/revoke`, { reason: 'Revoked by issuer' });
      toast.success('Certificate revoked');
      await loadData();
    } catch {
      toast.error('Failed to revoke certificate');
    }
  };

  const handleDownloadPdf = async (credentialId: string) => {
    try {
      const res = await api.get(`/certificates/${encodeURIComponent(credentialId)}/pdf`, {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(res.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${credentialId}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Failed to download certificate PDF');
    }
  };

  const openQrPreview = async (cert: CertificateRecord) => {
    const verifyUrl = `${window.location.origin}/verify/${cert.credentialId}`;
    const dataUrl = await QRCode.toDataURL(verifyUrl, { width: 260, margin: 1 });
    setQrModal({ cert, dataUrl });
  };

  return (
    <div className="space-y-6">
      <DashboardHero
        eyebrow={isStaff ? 'Credential Registry' : 'My Credentials'}
        title="Course Certificates"
        description={
          isStaff
            ? 'Upload certificate formats, issue completion certificates with embedded QR codes, and manage ledger records.'
            : 'View, download, and verify your earned course completion certificates.'
        }
      />

      {isStaff && (
        <div className="grid gap-6 lg:grid-cols-2">
          <PanelCard
            title="Upload Certificate Format"
            subtitle="Accepts PDF, PNG, or JPEG template backgrounds"
          >
            <form onSubmit={handleTemplateUpload} className="space-y-3.5">
              <Input
                placeholder="Format name (e.g. BCA Completion 2026)"
                value={tplName}
                onChange={(e) => setTplName(e.target.value)}
                required
              />
              <Input
                placeholder="Course / Subject name"
                value={tplCourse}
                onChange={(e) => setTplCourse(e.target.value)}
                required
              />
              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-dashed border-border bg-secondary/40 px-4 py-3 text-[13px] text-muted-foreground hover:bg-secondary/70">
                <span className="truncate">
                  {tplFile ? tplFile.name : 'Choose PDF, PNG, or JPEG format file'}
                </span>
                <FileUp className="h-4 w-4 shrink-0 text-brass" />
                <input
                  type="file"
                  accept=".pdf,image/png,image/jpeg"
                  onChange={(e) => setTplFile(e.target.files?.[0] || null)}
                  className="sr-only"
                />
              </label>
              <Button type="submit" disabled={uploading} className="w-full rounded-full">
                {uploading ? 'Uploading...' : 'Save Certificate Format'}
              </Button>
            </form>

            {templates.length > 0 && (
              <div className="mt-5 divide-y divide-border border-t border-border pt-3">
                {templates.map((tpl) => (
                  <div key={tpl.id} className="flex items-center justify-between gap-2 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-foreground">{tpl.name}</p>
                      <p className="truncate text-[11.5px] text-muted-foreground">{tpl.courseName}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteTemplate(tpl.id)}
                      aria-label="Delete template"
                      className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </PanelCard>

          <PanelCard
            title="Issue Course Certificate"
            subtitle="Generates stamped PDF with QR verification & ledger block"
          >
            <form onSubmit={handleIssue} className="space-y-3.5">
              <select
                value={templateId}
                onChange={(e) => {
                  setTemplateId(e.target.value);
                  const chosen = templates.find((t) => t.id === e.target.value);
                  if (chosen && !courseName) setCourseName(chosen.courseName);
                }}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-[13.5px] text-foreground"
              >
                <option value="">Default K.E.S. Shroff Certificate Format</option>
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.courseName})
                  </option>
                ))}
              </select>

              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  placeholder="Student full name"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  required
                />
                <Input
                  placeholder="Roll number (optional)"
                  value={rollNumber}
                  onChange={(e) => setRollNumber(e.target.value)}
                />
              </div>

              <Input
                placeholder="Course / Programme name"
                value={courseName}
                onChange={(e) => setCourseName(e.target.value)}
                required
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  placeholder="Grade (e.g. A+, First Class)"
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  required
                />
                <Input
                  type="date"
                  value={completionDate}
                  onChange={(e) => setCompletionDate(e.target.value)}
                  required
                />
              </div>

              <Button type="submit" disabled={issuing} className="w-full rounded-full">
                <Plus className="mr-1.5 h-4 w-4" />
                {issuing ? 'Issuing...' : 'Issue Certificate'}
              </Button>
            </form>
          </PanelCard>
        </div>
      )}

      <PanelCard
        title={isStaff ? 'Issued Certificates Ledger' : 'Earned Certificates'}
        subtitle="Cryptographically chained credentials verifiable via QR code"
      >
        {loading ? (
          <p className="py-8 text-center text-sm text-muted-foreground">Loading certificates...</p>
        ) : certificates.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-10 text-center">
            <Award className="h-8 w-8 text-muted-foreground/60" />
            <p className="text-sm text-muted-foreground">No certificates issued yet.</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {certificates.map((cert) => (
              <div
                key={cert.id}
                className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[14.5px] font-semibold text-foreground">
                      {cert.studentName}
                    </span>
                    <Badge variant={cert.status === 'ISSUED' ? 'success' : 'destructive'}>
                      {cert.status}
                    </Badge>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      Block #{cert.blockIndex}
                    </span>
                  </div>
                  <p className="text-[13px] text-muted-foreground">
                    {cert.courseName} · Grade: <strong className="text-foreground">{cert.grade}</strong> ·{' '}
                    {cert.completionDate}
                  </p>
                  <p className="font-mono text-[11px] text-muted-foreground">
                    ID: {cert.credentialId} · Hash: {cert.blockHash.slice(0, 18)}...
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void openQrPreview(cert)}
                  >
                    <QrCode className="mr-1.5 h-3.5 w-3.5" />
                    QR
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void handleDownloadPdf(cert.credentialId)}
                  >
                    <Download className="mr-1.5 h-3.5 w-3.5" />
                    PDF
                  </Button>
                  <Link
                    to={`/verify/${encodeURIComponent(cert.credentialId)}`}
                    className={cn(
                      'inline-flex h-8 items-center gap-1 rounded-md border border-border px-2.5 text-xs font-medium text-foreground hover:bg-secondary'
                    )}
                  >
                    <span>Verify</span>
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                  {isStaff && cert.status === 'ISSUED' && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleRevoke(cert.id)}
                      className="text-destructive hover:bg-destructive/10"
                    >
                      <ShieldAlert className="mr-1 h-3.5 w-3.5" />
                      Revoke
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </PanelCard>

      {qrModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => setQrModal(null)}
        >
          <div
            className="w-full max-w-xs rounded-xl border border-border bg-card p-6 text-center shadow-app-frame"
            onClick={(e) => e.stopPropagation()}
          >
            <CheckCircle2 className="mx-auto h-6 w-6 text-emerald-600 dark:text-emerald-400" />
            <h3 className="mt-2 text-[15px] font-semibold text-foreground">
              {qrModal.cert.studentName}
            </h3>
            <p className="text-[12px] text-muted-foreground">{qrModal.cert.courseName}</p>
            <img
              src={qrModal.dataUrl}
              alt="Certificate verification QR code"
              className="mx-auto my-4 h-48 w-48 rounded-lg border border-border bg-white p-2"
            />
            <p className="font-mono text-[10.5px] text-muted-foreground break-all">
              Block #{qrModal.cert.blockIndex} · {qrModal.cert.credentialId}
            </p>
            <Button className="mt-4 w-full rounded-full" onClick={() => setQrModal(null)}>
              Close
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
