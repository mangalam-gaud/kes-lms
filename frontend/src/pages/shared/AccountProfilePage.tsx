import { useState, useEffect, useCallback, useMemo, useRef, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Laptop,
  Loader2,
  Lock,
  Monitor,
  Shield,
  Trash2,
  Upload,
  User as UserIcon,
} from 'lucide-react';
import api from '@/services/api';
import { useAuth } from '@/hooks/useAuth';
import { API_BASE_URL } from '@/lib/constants';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import PageLoader from '@/components/common/PageLoader';
import TwoFactorSettingsPanel from '@/components/auth/TwoFactorSettingsPanel';
import { DashboardErrorState, DashboardHero } from '@/components/dashboard/DashboardPrimitives';
import { formatDate, formatTime, getInitials } from '@/lib/utils';

type TabKey = 'account' | 'rbac' | 'security';

interface NamedEntity {
  name?: string;
  code?: string;
  number?: number;
}

interface ProfileDetails {
  firstName?: string | null;
  lastName?: string | null;
  phone?: string | null;
  profilePhoto?: string | null;
  gender?: string | null;
  dateOfBirth?: string | null;
  qualification?: string | null;
  designation?: string | null;
  experience?: number | null;
  availability?: string | null;
  teacherId?: string | null;
  studentId?: string | null;
  enrollmentYear?: number | null;
  department?: string | NamedEntity | null;
  course?: string | NamedEntity | null;
  currentSemester?: string | number | NamedEntity | null;
}

interface AccountProfileData {
  id: string;
  username: string;
  email?: string | null;
  emailVerified: boolean;
  role: 'ADMIN' | 'TEACHER' | 'STUDENT';
  status: string;
  mustChangePassword: boolean;
  lastLoginAt?: string | null;
  createdAt?: string | null;
  permissions: string[];
  editableFields: string[];
  profile: ProfileDetails;
}

interface ActiveSession {
  id: string;
  createdAt: string;
  expiresAt: string;
  ipAddress?: string | null;
  userAgent?: string | null;
  isCurrent: boolean;
}

interface RememberedDevice {
  id: string;
  deviceIdentifier?: string | null;
  deviceName?: string | null;
  browser?: string | null;
  operatingSystem?: string | null;
  lastUsedAt?: string | null;
  ipAddress?: string | null;
  createdAt: string;
}

interface FormValues {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  gender: string;
  dateOfBirth: string;
  qualification: string;
  designation: string;
  experience: string;
  availability: string;
}

const ALLOWED_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const AVAILABILITY_OPTIONS = ['AVAILABLE', 'BUSY', 'ON_LEAVE', 'UNAVAILABLE'] as const;
const GENDER_OPTIONS = ['MALE', 'FEMALE', 'OTHER'] as const;

const ROLE_LABELS: Record<AccountProfileData['role'], string> = {
  ADMIN: 'Administrator',
  TEACHER: 'Faculty',
  STUDENT: 'Student',
};

const ROLE_DESK_DESCRIPTIONS: Record<AccountProfileData['role'], string> = {
  ADMIN: 'Manage your institutional identity, administrative permissions, and active sign-in sessions.',
  TEACHER: 'Update your faculty dossier, inspect granted teaching permissions, and review device access.',
  STUDENT: 'Review your enrollment record, update allowed contact details, and manage account security.',
};

function resolveMediaUrl(path?: string | null): string | null {
  if (!path) return null;
  if (/^https?:\/\//i.test(path) || path.startsWith('blob:') || path.startsWith('data:')) {
    return path;
  }
  if (/^https?:\/\//i.test(API_BASE_URL)) {
    try {
      const origin = new URL(API_BASE_URL).origin;
      return `${origin}${path.startsWith('/') ? '' : '/'}${path}`;
    } catch {
      return path;
    }
  }
  return path;
}

function toDateInput(value?: string | null): string {
  if (!value) return '';
  const match = value.match(/^\d{4}-\d{2}-\d{2}/);
  if (match) return match[0];
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toISOString().slice(0, 10);
}

function formatNamedValue(value?: string | number | NamedEntity | null): string {
  if (value === null || value === undefined || value === '') return 'Not assigned';
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  if (value.name && value.code) return `${value.name} (${value.code})`;
  if (value.name) return value.name;
  if (value.number !== undefined) return `Semester ${value.number}`;
  return 'Not assigned';
}

function formatDateTime(value: string): string {
  return `${formatDate(value)}, ${formatTime(value)}`;
}

function extractApiError(error: unknown, fallback: string): string {
  const err = error as {
    response?: { data?: { message?: string; error?: string; errors?: Array<{ message?: string }> } };
    message?: string;
  };
  const firstValidation = err?.response?.data?.errors?.[0]?.message;
  return firstValidation || err?.response?.data?.message || err?.response?.data?.error || err?.message || fallback;
}

function buildInitialForm(data: AccountProfileData): FormValues {
  const p = data.profile || {};
  return {
    firstName: p.firstName ?? '',
    lastName: p.lastName ?? '',
    phone: p.phone ?? '',
    email: data.email ?? '',
    gender: p.gender ?? '',
    dateOfBirth: toDateInput(p.dateOfBirth),
    qualification: p.qualification ?? '',
    designation: p.designation ?? '',
    experience: p.experience !== null && p.experience !== undefined ? String(p.experience) : '',
    availability: p.availability ?? 'AVAILABLE',
  };
}

function humanizeToken(raw: string): string {
  return raw
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function getPermissionMeta(perm: string): { module: string; label: string; scope: 'Read' | 'Write' | 'Admin' } {
  const parts = perm.split(/[:.]/).filter(Boolean);
  const rawModule = parts[0] || 'general';
  const rawAction = parts.slice(1).join(' ') || 'access';
  const lowerAction = rawAction.toLowerCase();

  let scope: 'Read' | 'Write' | 'Admin' = 'Write';
  if (/(read|view|list|get|export|download|own)/.test(lowerAction)) {
    scope = 'Read';
  }
  if (/(delete|remove|manage|admin|restore|revoke|configure|write|create|update|edit|assign|grade|publish|upload|broadcast|send|execute|trigger)/.test(lowerAction)) {
    scope = /(delete|remove|admin|restore|revoke|configure|security|backup)/.test(lowerAction) ? 'Admin' : 'Write';
  }

  return {
    module: humanizeToken(rawModule),
    label: parts.length > 1 ? `${humanizeToken(rawAction)} ${humanizeToken(rawModule).toLowerCase()}` : humanizeToken(perm),
    scope,
  };
}

function statusBadgeVariant(status: string): 'success' | 'warning' | 'destructive' | 'secondary' {
  const upper = status.toUpperCase();
  if (upper === 'ACTIVE') return 'success';
  if (upper === 'PENDING' || upper === 'INACTIVE') return 'warning';
  if (upper === 'SUSPENDED' || upper === 'LOCKED' || upper === 'DELETED') return 'destructive';
  return 'secondary';
}

export default function AccountProfilePage() {
  const { fetchMe } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [tab, setTab] = useState<TabKey>('account');
  const [data, setData] = useState<AccountProfileData | null>(null);
  const [form, setForm] = useState<FormValues | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [removingPhoto, setRemovingPhoto] = useState(false);

  const [securityLoaded, setSecurityLoaded] = useState(false);
  const [securityLoading, setSecurityLoading] = useState(false);
  const [securityError, setSecurityError] = useState<string | null>(null);
  const [sessions, setSessions] = useState<ActiveSession[]>([]);
  const [devices, setDevices] = useState<RememberedDevice[]>([]);
  const [revokingSessionId, setRevokingSessionId] = useState<string | null>(null);
  const [removingDeviceId, setRemovingDeviceId] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<{ success: boolean; data: AccountProfileData }>('/profile');
      if (res.data?.success && res.data.data) {
        setData(res.data.data);
        setForm(buildInitialForm(res.data.data));
      } else {
        setError('Unable to load your account profile.');
      }
    } catch (err) {
      setError(extractApiError(err, 'Unable to load your account profile.'));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadSecurity = useCallback(async () => {
    setSecurityLoading(true);
    setSecurityError(null);
    try {
      const [sessRes, devRes] = await Promise.all([
        api.get<{ success: boolean; data: ActiveSession[] }>('/auth/sessions'),
        api.get<{ success: boolean; data: RememberedDevice[] }>('/auth/devices'),
      ]);
      setSessions(Array.isArray(sessRes.data?.data) ? sessRes.data.data : []);
      setDevices(Array.isArray(devRes.data?.data) ? devRes.data.data : []);
      setSecurityLoaded(true);
    } catch (err) {
      setSecurityError(extractApiError(err, 'Unable to load session and device records.'));
    } finally {
      setSecurityLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    if (tab === 'security' && !securityLoaded && !securityLoading) {
      void loadSecurity();
    }
  }, [tab, securityLoaded, securityLoading, loadSecurity]);

  useEffect(() => {
    return () => {
      if (photoPreview && photoPreview.startsWith('blob:')) {
        URL.revokeObjectURL(photoPreview);
      }
    };
  }, [photoPreview]);

  const editableSet = useMemo(() => new Set(data?.editableFields ?? []), [data?.editableFields]);
  const baselineForm = useMemo(() => (data ? buildInitialForm(data) : null), [data]);

  const isDirty = useMemo(() => {
    if (!form || !baselineForm) return false;
    return data?.editableFields.some((field) => {
      const key = field as keyof FormValues;
      return key in form && form[key] !== baselineForm[key];
    }) ?? false;
  }, [form, baselineForm, data?.editableFields]);

  const groupedPermissions = useMemo(() => {
    const groups = new Map<string, Array<{ raw: string; label: string; scope: 'Read' | 'Write' | 'Admin' }>>();
    for (const perm of data?.permissions ?? []) {
      const meta = getPermissionMeta(perm);
      const list = groups.get(meta.module) ?? [];
      list.push({ raw: perm, label: meta.label, scope: meta.scope });
      groups.set(meta.module, list);
    }
    return Array.from(groups.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [data?.permissions]);

  const handleFieldChange = (field: keyof FormValues, value: string) => {
    setFormError(null);
    setForm((prev) => (prev ? { ...prev, [field]: value } : prev));
  };

  const handleResetForm = () => {
    if (!baselineForm) return;
    setForm(baselineForm);
    setFormError(null);
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!data || !form || !baselineForm) return;

    const payload: Record<string, string | number | null> = {};
    for (const field of data.editableFields) {
      const key = field as keyof FormValues;
      if (!(key in form)) continue;
      if (form[key] === baselineForm[key]) continue;

      if (key === 'email') {
        const trimmed = form.email.trim();
        if (!trimmed) {
          setFormError('Email address cannot be blank.');
          return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
          setFormError('Enter a valid email address.');
          return;
        }
        payload.email = trimmed;
      } else if (key === 'firstName' || key === 'lastName') {
        const trimmed = form[key].trim();
        if (!trimmed) {
          setFormError(`${key === 'firstName' ? 'First name' : 'Last name'} cannot be empty.`);
          return;
        }
        payload[key] = trimmed;
      } else if (key === 'experience') {
        const trimmed = form.experience.trim();
        if (!trimmed) {
          payload.experience = null;
        } else {
          const parsed = Number(trimmed);
          if (!Number.isFinite(parsed) || parsed < 0 || parsed > 80) {
            setFormError('Experience must be a number between 0 and 80 years.');
            return;
          }
          payload.experience = parsed;
        }
      } else if (key === 'dateOfBirth') {
        payload.dateOfBirth = form.dateOfBirth ? form.dateOfBirth : null;
      } else {
        const trimmed = form[key].trim();
        payload[key] = trimmed || null;
      }
    }

    if (Object.keys(payload).length === 0) {
      toast('No changes to save.');
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      const res = await api.patch<{ success: boolean; data?: AccountProfileData; message?: string }>('/profile', payload);
      if (res.data?.success) {
        toast.success(res.data.message || 'Account profile updated.');
        if (res.data.data && Array.isArray(res.data.data.editableFields) && res.data.data.profile) {
          setData(res.data.data);
          setForm(buildInitialForm(res.data.data));
        } else {
          await loadProfile();
        }
        void fetchMe();
      } else {
        setFormError(res.data?.message || 'Could not update profile.');
      }
    } catch (err) {
      const msg = extractApiError(err, 'Could not update profile.');
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!ALLOWED_PHOTO_TYPES.includes(file.type)) {
      toast.error('Please upload a JPG, PNG, GIF, or WebP image.');
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      toast.error('Profile photo must be 5 MB or smaller.');
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setPhotoPreview((prev) => {
      if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
      return previewUrl;
    });

    setUploadingPhoto(true);
    try {
      const formData = new FormData();
      formData.append('photo', file);
      const res = await api.post<{ success: boolean; data?: { profilePhoto?: string | null } }>(
        '/profile/photo',
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );
      if (res.data?.success) {
        const uploadedPath = res.data.data?.profilePhoto ?? null;
        setData((prev) =>
          prev
            ? {
                ...prev,
                profile: { ...prev.profile, profilePhoto: uploadedPath },
              }
            : prev
        );
        setPhotoPreview(null);
        toast.success('Profile photo updated.');
        void fetchMe();
      } else {
        setPhotoPreview(null);
        toast.error('Failed to upload photo.');
      }
    } catch (err) {
      setPhotoPreview(null);
      toast.error(extractApiError(err, 'Failed to upload photo.'));
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleRemovePhoto = async () => {
    setRemovingPhoto(true);
    try {
      const res = await api.delete<{ success: boolean }>('/profile/photo');
      if (res.data?.success) {
        setData((prev) =>
          prev
            ? {
                ...prev,
                profile: { ...prev.profile, profilePhoto: null },
              }
            : prev
        );
        setPhotoPreview(null);
        toast.success('Profile photo removed.');
        void fetchMe();
      } else {
        toast.error('Failed to remove photo.');
      }
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to remove photo.'));
    } finally {
      setRemovingPhoto(false);
    }
  };

  const handleRevokeSession = async (sessionId: string) => {
    setRevokingSessionId(sessionId);
    try {
      await api.delete(`/auth/sessions/${sessionId}`);
      toast.success('Session revoked.');
      await loadSecurity();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to revoke session.'));
    } finally {
      setRevokingSessionId(null);
    }
  };

  const handleRemoveDevice = async (deviceId: string) => {
    setRemovingDeviceId(deviceId);
    try {
      await api.delete(`/auth/devices/${deviceId}`);
      toast.success('Device removed.');
      await loadSecurity();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to remove device.'));
    } finally {
      setRemovingDeviceId(null);
    }
  };

  if (loading) return <PageLoader message="Loading account profile…" />;
  if (error || !data || !form) {
    return (
      <DashboardErrorState
        message={error || 'Unable to load your account profile.'}
        onRetry={() => void loadProfile()}
      />
    );
  }

  const fullName = `${data.profile?.firstName || ''} ${data.profile?.lastName || ''}`.trim() || data.username;
  const activeAvatarUrl = photoPreview || resolveMediaUrl(data.profile?.profilePhoto);
  const securityHref = data.role === 'ADMIN' ? '/admin/security' : `/${data.role.toLowerCase()}/settings`;

  const readOnlyRows: Array<{ label: string; value: string; mono?: boolean }> = [
    { label: 'Username', value: data.username, mono: true },
    { label: 'Assigned role', value: ROLE_LABELS[data.role] },
    { label: 'Account status', value: humanizeToken(data.status.toLowerCase()) },
    ...(data.profile?.studentId ? [{ label: 'Student ID', value: data.profile.studentId, mono: true }] : []),
    ...(data.profile?.teacherId ? [{ label: 'Faculty ID', value: data.profile.teacherId, mono: true }] : []),
    ...(data.profile?.department ? [{ label: 'Department', value: formatNamedValue(data.profile.department) }] : []),
    ...(data.profile?.course ? [{ label: 'Course', value: formatNamedValue(data.profile.course) }] : []),
    ...(data.profile?.currentSemester !== null && data.profile?.currentSemester !== undefined
      ? [{ label: 'Current semester', value: formatNamedValue(data.profile.currentSemester) }]
      : []),
    ...(data.profile?.enrollmentYear !== null && data.profile?.enrollmentYear !== undefined
      ? [{ label: 'Enrollment year', value: String(data.profile.enrollmentYear), mono: true }]
      : []),
    { label: 'Email verification', value: data.emailVerified ? 'Verified' : 'Unverified' },
  ];

  const writeScopeCount = data.permissions.filter((p) => getPermissionMeta(p).scope !== 'Read').length;

  return (
    <div className="space-y-6 animate-fade-up">
      <DashboardHero
        eyebrow="Institutional identity"
        title="Account profile"
        description={ROLE_DESK_DESCRIPTIONS[data.role]}
      />

      {/* Identity Masthead */}
      <section className="rounded-sm border border-foreground/15 bg-card p-5 sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-sm border border-foreground/20 bg-primary">
              {activeAvatarUrl ? (
                <img
                  src={activeAvatarUrl}
                  alt={fullName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center font-display text-[26px] font-medium text-primary-foreground">
                  {getInitials(data.profile?.firstName, data.profile?.lastName, data.username)}
                </div>
              )}
              {(uploadingPhoto || removingPhoto) && (
                <div className="absolute inset-0 flex items-center justify-center bg-pine-950/65">
                  <Loader2 className="h-5 w-5 animate-spin text-linen-50" />
                </div>
              )}
            </div>

            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate font-display text-[24px] font-medium leading-tight tracking-[-0.02em] text-foreground sm:text-[26px]">
                  {fullName}
                </h2>
                <Badge variant="default">{ROLE_LABELS[data.role]}</Badge>
                <Badge variant={statusBadgeVariant(data.status)}>{data.status}</Badge>
                <Badge variant={data.emailVerified ? 'success' : 'warning'}>
                  {data.emailVerified ? 'Email verified' : 'Unverified'}
                </Badge>
              </div>
              <p className="font-mono text-[12px] text-muted-foreground">
                @{data.username}
                {data.email ? <span className="mx-2 text-border">·</span> : null}
                {data.email}
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/gif,image/webp"
                  onChange={handlePhotoSelect}
                  className="sr-only"
                  aria-label="Upload profile photo"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={uploadingPhoto || removingPhoto}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {uploadingPhoto ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5 text-brass" />}
                  <span>{data.profile?.profilePhoto ? 'Replace photo' : 'Upload photo'}</span>
                </Button>
                {data.profile?.profilePhoto && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={uploadingPhoto || removingPhoto}
                    onClick={handleRemovePhoto}
                    className="text-oxblood-600 hover:text-oxblood-700 dark:text-oxblood-300 dark:hover:text-oxblood-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </Button>
                )}
                <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-muted-foreground">
                  JPG, PNG, GIF or WebP · Max 5 MB
                </span>
              </div>
            </div>
          </div>

          <dl className="grid shrink-0 grid-cols-2 gap-x-6 gap-y-2 border-t border-border pt-4 sm:gap-x-8 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
            <div>
              <dt className="editorial-kicker text-muted-foreground">Member since</dt>
              <dd className="mt-1 font-mono text-[12px] text-foreground tabular-nums">
                {data.createdAt ? formatDate(data.createdAt) : '—'}
              </dd>
            </div>
            <div>
              <dt className="editorial-kicker text-muted-foreground">Last sign-in</dt>
              <dd className="mt-1 font-mono text-[12px] text-foreground tabular-nums">
                {data.lastLoginAt ? formatDate(data.lastLoginAt) : 'Never'}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Underline Navigation Tabs */}
      <div className="flex gap-1 overflow-x-auto border-b border-border" role="tablist" aria-label="Account sections">
        {(
          [
            { key: 'account', label: 'Account', icon: UserIcon },
            { key: 'rbac', label: 'Access & RBAC', icon: Shield },
            { key: 'security', label: 'Security', icon: KeyRound },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.key)}
              className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-4 py-2.5 text-[13px] font-medium transition-colors ${
                active
                  ? 'border-brass text-foreground'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              <Icon className={`h-3.5 w-3.5 ${active ? 'text-brass' : ''}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* ACCOUNT TAB */}
      {tab === 'account' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <CardHeader className="border-b border-border pb-4">
              <p className="editorial-kicker text-brass">Self-service fields</p>
              <CardTitle>Editable Details</CardTitle>
              <p className="text-[13px] text-muted-foreground">
                Only fields permitted for your role ({ROLE_LABELS[data.role].toLowerCase()}) may be updated here.
              </p>
            </CardHeader>
            <CardContent className="pt-5 sm:pt-6">
              {data.editableFields.length === 0 ? (
                <p className="rounded-sm border border-dashed border-border bg-secondary/35 px-4 py-8 text-center font-mono text-[12px] text-muted-foreground">
                  No self-service fields are enabled for this role.
                </p>
              ) : (
                <form onSubmit={handleSaveProfile} className="space-y-5" noValidate>
                  {formError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-sm border border-destructive/35 bg-destructive/10 px-3.5 py-2.5 text-[13px] text-destructive"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{formError}</span>
                    </div>
                  )}

                  {(editableSet.has('firstName') || editableSet.has('lastName')) && (
                    <div className="grid gap-4 sm:grid-cols-2">
                      {editableSet.has('firstName') && (
                        <div className="space-y-1.5">
                          <Label htmlFor="profile-firstName" className="editorial-kicker text-muted-foreground">
                            First name
                          </Label>
                          <Input
                            id="profile-firstName"
                            value={form.firstName}
                            onChange={(e) => handleFieldChange('firstName', e.target.value)}
                            placeholder="First name"
                          />
                        </div>
                      )}
                      {editableSet.has('lastName') && (
                        <div className="space-y-1.5">
                          <Label htmlFor="profile-lastName" className="editorial-kicker text-muted-foreground">
                            Last name
                          </Label>
                          <Input
                            id="profile-lastName"
                            value={form.lastName}
                            onChange={(e) => handleFieldChange('lastName', e.target.value)}
                            placeholder="Last name"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {(editableSet.has('phone') || editableSet.has('email')) && (
                    <div className="grid gap-4 sm:grid-cols-2">
                      {editableSet.has('phone') && (
                        <div className="space-y-1.5">
                          <Label htmlFor="profile-phone" className="editorial-kicker text-muted-foreground">
                            Phone number
                          </Label>
                          <Input
                            id="profile-phone"
                            type="tel"
                            value={form.phone}
                            onChange={(e) => handleFieldChange('phone', e.target.value)}
                            placeholder="+91 98000 00000"
                            className="font-mono"
                          />
                        </div>
                      )}
                      {editableSet.has('email') && (
                        <div className="space-y-1.5">
                          <Label htmlFor="profile-email" className="editorial-kicker text-muted-foreground">
                            Email address
                          </Label>
                          <Input
                            id="profile-email"
                            type="email"
                            value={form.email}
                            onChange={(e) => handleFieldChange('email', e.target.value)}
                            placeholder="name@kesshroffcollege.edu"
                          />
                          <p className="font-mono text-[10.5px] text-muted-foreground">
                            Changing your email resets verification status.
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {(editableSet.has('gender') || editableSet.has('dateOfBirth')) && (
                    <div className="grid gap-4 sm:grid-cols-2">
                      {editableSet.has('gender') && (
                        <div className="space-y-1.5">
                          <Label htmlFor="profile-gender" className="editorial-kicker text-muted-foreground">
                            Gender
                          </Label>
                          <select
                            id="profile-gender"
                            value={form.gender}
                            onChange={(e) => handleFieldChange('gender', e.target.value)}
                            className="flex h-10 w-full rounded-sm border border-input bg-card px-3 text-[13.5px] text-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                          >
                            <option value="">Not specified</option>
                            {GENDER_OPTIONS.map((g) => (
                              <option key={g} value={g}>
                                {humanizeToken(g.toLowerCase())}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                      {editableSet.has('dateOfBirth') && (
                        <div className="space-y-1.5">
                          <Label htmlFor="profile-dob" className="editorial-kicker text-muted-foreground">
                            Date of birth
                          </Label>
                          <Input
                            id="profile-dob"
                            type="date"
                            value={form.dateOfBirth}
                            onChange={(e) => handleFieldChange('dateOfBirth', e.target.value)}
                            className="font-mono"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {(editableSet.has('qualification') || editableSet.has('designation')) && (
                    <div className="grid gap-4 sm:grid-cols-2">
                      {editableSet.has('qualification') && (
                        <div className="space-y-1.5">
                          <Label htmlFor="profile-qualification" className="editorial-kicker text-muted-foreground">
                            Qualification
                          </Label>
                          <Input
                            id="profile-qualification"
                            value={form.qualification}
                            onChange={(e) => handleFieldChange('qualification', e.target.value)}
                            placeholder="e.g. Ph.D., M.Sc."
                          />
                        </div>
                      )}
                      {editableSet.has('designation') && (
                        <div className="space-y-1.5">
                          <Label htmlFor="profile-designation" className="editorial-kicker text-muted-foreground">
                            Designation
                          </Label>
                          <Input
                            id="profile-designation"
                            value={form.designation}
                            onChange={(e) => handleFieldChange('designation', e.target.value)}
                            placeholder="e.g. Associate Professor"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {(editableSet.has('experience') || editableSet.has('availability')) && (
                    <div className="grid gap-4 sm:grid-cols-2">
                      {editableSet.has('experience') && (
                        <div className="space-y-1.5">
                          <Label htmlFor="profile-experience" className="editorial-kicker text-muted-foreground">
                            Experience (years)
                          </Label>
                          <Input
                            id="profile-experience"
                            type="number"
                            min={0}
                            max={80}
                            step={1}
                            value={form.experience}
                            onChange={(e) => handleFieldChange('experience', e.target.value)}
                            placeholder="0"
                            className="font-mono tabular-nums"
                          />
                        </div>
                      )}
                      {editableSet.has('availability') && (
                        <div className="space-y-1.5">
                          <Label htmlFor="profile-availability" className="editorial-kicker text-muted-foreground">
                            Availability
                          </Label>
                          <select
                            id="profile-availability"
                            value={form.availability}
                            onChange={(e) => handleFieldChange('availability', e.target.value)}
                            className="flex h-10 w-full rounded-sm border border-input bg-card px-3 text-[13.5px] text-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                          >
                            {AVAILABILITY_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {humanizeToken(opt.toLowerCase())}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-border pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={!isDirty || saving}
                      onClick={handleResetForm}
                    >
                      Reset
                    </Button>
                    <Button type="submit" size="sm" disabled={!isDirty || saving}>
                      {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                      <span>{saving ? 'Saving…' : 'Save changes'}</span>
                    </Button>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader className="border-b border-border pb-4">
              <div className="flex items-center justify-between gap-2">
                <p className="editorial-kicker text-brass">Institutional ledger</p>
                <span className="inline-flex items-center gap-1 rounded-sm border border-border bg-secondary/70 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-muted-foreground">
                  <Lock className="h-2.5 w-2.5 text-brass" />
                  Managed by Administration
                </span>
              </div>
              <CardTitle>Read-only Record</CardTitle>
            </CardHeader>
            <CardContent className="p-0 sm:p-0">
              <dl className="divide-y divide-border text-[13.5px]">
                {readOnlyRows.map((row) => (
                  <div key={row.label} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 sm:px-6">
                    <dt className="editorial-kicker text-muted-foreground">{row.label}</dt>
                    <dd
                      className={
                        row.mono
                          ? 'break-all text-right font-mono text-[12px] font-medium text-foreground tabular-nums'
                          : 'text-right font-medium text-foreground'
                      }
                    >
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ACCESS & RBAC TAB */}
      {tab === 'rbac' && (
        <div className="space-y-6">
          <div className="grid divide-y divide-border border-b border-foreground/15 sm:grid-cols-2 sm:divide-y-0 md:grid-cols-4 md:divide-x">
            {[
              { label: 'Effective role', value: ROLE_LABELS[data.role], tone: 'text-primary' },
              { label: 'Granted permissions', value: data.permissions.length, tone: 'text-foreground' },
              { label: 'Write / Admin scopes', value: writeScopeCount, tone: 'text-brass-600 dark:text-brass-300' },
              { label: 'Editable fields', value: data.editableFields.length, tone: 'text-pine-600 dark:text-pine-300' },
            ].map((item, idx) => (
              <div
                key={item.label}
                className={`px-5 py-4 ${idx % 2 === 1 ? 'sm:border-l sm:border-border md:border-l-0' : ''} ${idx >= 2 ? 'sm:border-t sm:border-border md:border-t-0' : ''}`}
              >
                <p className="editorial-kicker text-muted-foreground">{item.label}</p>
                <p className={`mt-2 font-display text-[30px] font-medium leading-none tabular-nums ${item.tone}`}>
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          <Card>
            <CardHeader className="border-b border-border pb-4">
              <p className="editorial-kicker text-brass">Role-based access matrix</p>
              <CardTitle>Effective Permissions</CardTitle>
              <p className="text-[13px] text-muted-foreground">
                Verified server-side against your live database role on every authenticated request.
              </p>
            </CardHeader>
            <CardContent className="p-0 sm:p-0">
              {groupedPermissions.length === 0 ? (
                <div className="p-8 text-center font-mono text-[12px] text-muted-foreground">
                  No explicit permissions returned for this account.
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {groupedPermissions.map(([moduleName, perms]) => (
                    <div key={moduleName} className="px-5 py-4 sm:px-6">
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <h3 className="font-display text-[17px] font-medium text-foreground">{moduleName}</h3>
                        <span className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-muted-foreground tabular-nums">
                          {perms.length} {perms.length === 1 ? 'entry' : 'entries'}
                        </span>
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        {perms.map((perm) => (
                          <div
                            key={perm.raw}
                            className="flex items-start justify-between gap-2 rounded-sm border border-border bg-background/55 px-3 py-2.5"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-[13px] font-medium text-foreground">{perm.label}</p>
                              <p className="mt-0.5 truncate font-mono text-[10.5px] text-muted-foreground">{perm.raw}</p>
                            </div>
                            <Badge
                              variant={
                                perm.scope === 'Admin'
                                  ? 'warning'
                                  : perm.scope === 'Write'
                                  ? 'default'
                                  : 'secondary'
                              }
                              className="shrink-0"
                            >
                              {perm.scope}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* SECURITY TAB */}
      {tab === 'security' && (
        <div className="space-y-6">
          {data.mustChangePassword && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-oxblood-500/40 bg-oxblood-500/10 px-5 py-3.5 text-[13px] text-oxblood-600 dark:text-oxblood-300"
            >
              <span className="flex items-center gap-2 font-medium">
                <AlertCircle className="h-4 w-4 shrink-0" />
                Action required: please rotate your default password.
              </span>
              <Link
                to={securityHref}
                className="font-mono text-[11px] uppercase tracking-[0.08em] underline decoration-oxblood-500/60 underline-offset-4"
              >
                Update password
              </Link>
            </div>
          )}

          <Card>
            <CardContent className="flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
              <div className="space-y-1">
                <p className="editorial-kicker text-brass">Credentials &amp; controls</p>
                <h3 className="font-display text-[20px] font-medium text-foreground">
                  Password &amp; {data.role === 'ADMIN' ? 'security console' : 'account settings'}
                </h3>
                <p className="text-[13px] text-muted-foreground">
                  Change your password, notification delivery, and portal security preferences.
                </p>
              </div>
              <Button variant="outline" size="sm" asChild>
                <Link to={securityHref}>
                  <span>Open {data.role === 'ADMIN' ? 'security console' : 'settings'}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-brass" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          <TwoFactorSettingsPanel />

          {securityLoading ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center gap-2 py-12">
                <Loader2 className="h-5 w-5 animate-spin text-brass" />
                <p className="editorial-kicker text-muted-foreground">Loading sessions and devices</p>
              </CardContent>
            </Card>
          ) : securityError ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center gap-3 py-10 text-center">
                <p className="text-[13.5px] text-muted-foreground">{securityError}</p>
                <Button variant="outline" size="sm" onClick={() => void loadSecurity()}>
                  Retry
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader className="border-b border-border pb-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="editorial-kicker text-brass">Active tokens</p>
                    <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                      {sessions.length}
                    </span>
                  </div>
                  <CardTitle>Sessions</CardTitle>
                </CardHeader>
                <CardContent className="p-0 sm:p-0">
                  {sessions.length === 0 ? (
                    <p className="p-6 text-center font-mono text-[12px] text-muted-foreground">
                      No sessions recorded.
                    </p>
                  ) : (
                    <div className="divide-y divide-border">
                      {sessions.map((s) => (
                        <div key={s.id} className="flex items-start justify-between gap-3 px-5 py-4 sm:px-6">
                          <div className="flex min-w-0 items-start gap-3">
                            <Monitor className="mt-0.5 h-4 w-4 shrink-0 text-brass" />
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="truncate text-[13px] font-medium text-foreground">
                                  {s.userAgent ? s.userAgent.slice(0, 48) : 'Browser session'}
                                </p>
                                <Badge variant={s.isCurrent ? 'success' : 'secondary'}>
                                  {s.isCurrent ? 'Active' : 'Revoked'}
                                </Badge>
                              </div>
                              <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                                IP {s.ipAddress || 'Unknown'} · Started {formatDateTime(s.createdAt)}
                              </p>
                              <p className="font-mono text-[10.5px] text-muted-foreground tabular-nums">
                                Expires {formatDateTime(s.expiresAt)}
                              </p>
                            </div>
                          </div>
                          {s.isCurrent && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={revokingSessionId === s.id}
                              onClick={() => void handleRevokeSession(s.id)}
                              className="shrink-0"
                            >
                              {revokingSessionId === s.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Revoke'}
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="border-b border-border pb-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="editorial-kicker text-brass">Trusted clients</p>
                    <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                      {devices.length}
                    </span>
                  </div>
                  <CardTitle>Remembered Devices</CardTitle>
                </CardHeader>
                <CardContent className="p-0 sm:p-0">
                  {devices.length === 0 ? (
                    <p className="p-6 text-center font-mono text-[12px] text-muted-foreground">
                      No remembered devices recorded.
                    </p>
                  ) : (
                    <div className="divide-y divide-border">
                      {devices.map((d) => (
                        <div key={d.id} className="flex items-start justify-between gap-3 px-5 py-4 sm:px-6">
                          <div className="flex min-w-0 items-start gap-3">
                            <Laptop className="mt-0.5 h-4 w-4 shrink-0 text-brass" />
                            <div className="min-w-0 space-y-1">
                              <p className="truncate text-[13px] font-medium text-foreground">
                                {d.deviceName || [d.browser, d.operatingSystem].filter(Boolean).join(' · ') || 'Registered device'}
                              </p>
                              <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                                IP {d.ipAddress || 'Unknown'}
                                {d.lastUsedAt ? ` · Last seen ${formatDateTime(d.lastUsedAt)}` : ''}
                              </p>
                              <p className="inline-flex items-center gap-1 font-mono text-[10.5px] text-pine-600 dark:text-pine-300">
                                <CheckCircle2 className="h-3 w-3" />
                                Added {formatDate(d.createdAt)}
                              </p>
                            </div>
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={removingDeviceId === d.id}
                            onClick={() => void handleRemoveDevice(d.id)}
                            className="shrink-0"
                          >
                            {removingDeviceId === d.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Remove'}
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
