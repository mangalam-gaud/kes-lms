import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';
import { Label } from '../../components/ui/label';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { Building2, Mail, Phone, Globe, MapPin, Save, Pencil, Loader2 } from 'lucide-react';

interface InstituteData {
  id: string;
  name: string;
  shortName?: string;
  code: string;
  email?: string;
  phone?: string;
  website?: string;
  logoUrl?: string;
  address?: string;
  city?: string;
  state?: string;
  country: string;
  postalCode?: string;
  description?: string;
  timezone: string;
  academicYearStartMonth: number;
  createdAt: string;
  updatedAt: string;
}

const TIMEZONES = [
  'Asia/Kolkata', 'Asia/Dubai', 'Asia/Singapore', 'Asia/Hong_Kong',
  'Asia/Shanghai', 'Asia/Tokyo', 'Asia/Bangkok', 'Asia/Karachi',
  'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles',
  'America/Sao_Paulo', 'Europe/London', 'Europe/Paris', 'Europe/Berlin',
  'Europe/Moscow', 'Africa/Cairo', 'Australia/Sydney', 'Pacific/Auckland', 'UTC',
];

const MONTHS = [
  { value: 1, label: 'January' }, { value: 2, label: 'February' },
  { value: 3, label: 'March' }, { value: 4, label: 'April' },
  { value: 5, label: 'May' }, { value: 6, label: 'June' },
  { value: 7, label: 'July' }, { value: 8, label: 'August' },
  { value: 9, label: 'September' }, { value: 10, label: 'October' },
  { value: 11, label: 'November' }, { value: 12, label: 'December' },
];

export default function InstitutePage() {
  const [institute, setInstitute] = useState<InstituteData | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState<Partial<InstituteData>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    fetchInstitute();
  }, []);

  const fetchInstitute = async () => {
    setLoading(true);
    try {
      const res = await api.get('/institute');
      const data = res.data?.data ?? res.data;
      setInstitute(data);
      setForm({
        name: data.name || '',
        shortName: data.shortName || '',
        email: data.email || '',
        phone: data.phone || '',
        website: data.website || '',
        address: data.address || '',
        city: data.city || '',
        state: data.state || '',
        country: data.country || 'India',
        postalCode: data.postalCode || '',
        description: data.description || '',
        timezone: data.timezone || 'Asia/Kolkata',
        academicYearStartMonth: data.academicYearStartMonth || 6,
      });
    } catch {
      toast.error('Failed to load institute data');
    } finally {
      setLoading(false);
    }
  };

  const updateField = (field: string, value: unknown) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const validate = (): boolean => {
    const errs: Record<string, string> = {};

    if (!form.name?.trim()) errs.name = 'Institute name is required';
    else if (form.name.length > 200) errs.name = 'Name must be at most 200 characters';

    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = 'Invalid email address';

    if (form.phone && !/^\d+$/.test(form.phone)) errs.phone = 'Phone must contain only digits';

    if (form.website && !/^https?:\/\/.+/.test(form.website)) errs.website = 'Invalid URL (must start with http:// or https://)';

    if (form.description && form.description.length > 1000) errs.description = 'Description must be at most 1000 characters';

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      await api.put('/institute', form);
      toast.success('Institute updated successfully');
      setEditMode(false);
      await fetchInstitute();
    } catch {
      toast.error('Failed to update institute');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (institute) {
      setForm({
        name: institute.name || '',
        shortName: institute.shortName || '',
        email: institute.email || '',
        phone: institute.phone || '',
        website: institute.website || '',
        address: institute.address || '',
        city: institute.city || '',
        state: institute.state || '',
        country: institute.country || 'India',
        postalCode: institute.postalCode || '',
        description: institute.description || '',
        timezone: institute.timezone || 'Asia/Kolkata',
        academicYearStartMonth: institute.academicYearStartMonth || 6,
      });
      setErrors({});
    }
    setEditMode(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-foreground/15 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          <p className="editorial-kicker text-brass flex items-center gap-2">
            <span className="inline-block h-px w-5 bg-brass" aria-hidden="true" />
            <span>Administration · Charter</span>
          </p>
          <h1 className="font-display text-[30px] font-medium leading-[1.1] tracking-[-0.025em] text-foreground sm:text-[34px]">
            Institute management
          </h1>
          <p className="text-[13.5px] text-muted-foreground">Manage your institute profile and settings</p>
        </div>
        {!editMode ? (
          <Button className="w-fit" onClick={() => setEditMode(true)}>
            <Pencil className="h-4 w-4" />
            Edit
          </Button>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={handleCancel} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-muted-foreground" />
                Profile
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-col items-center text-center">
                <div className="mb-3 flex h-24 w-24 items-center justify-center rounded-sm border border-border bg-primary-soft">
                  {institute?.logoUrl ? (
                    <img src={institute.logoUrl} alt={institute.name} className="h-24 w-24 rounded-sm object-cover" />
                  ) : (
                    <Building2 className="h-10 w-10 text-primary" />
                  )}
                </div>
                <h2 className="font-display text-[22px] font-medium leading-snug">{institute?.name}</h2>
                {institute?.shortName && (
                  <p className="text-sm text-muted-foreground">{institute.shortName}</p>
                )}
                <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">Code: {institute?.code}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Contact Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {institute?.email && (
                <div className="flex items-center gap-2 text-sm">
                  <Mail className="h-4 w-4 text-muted-foreground shrink-0" />
                  <span className="truncate">{institute.email}</span>
                </div>
              )}
              {institute?.phone && (
                <div className="flex items-center gap-2 text-sm">
                  <Phone className="h-4 w-4 text-muted-foreground shrink-0" />
                  <span>{institute.phone}</span>
                </div>
              )}
              {institute?.website && (
                <div className="flex items-center gap-2 text-sm">
                  <Globe className="h-4 w-4 text-muted-foreground shrink-0" />
                  <a href={institute.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline truncate">
                    {institute.website}
                  </a>
                </div>
              )}
              {(institute?.address || institute?.city || institute?.state) && (
                <div className="flex items-start gap-2 text-sm">
                  <MapPin className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                  <span>
                    {[institute.address, institute.city, institute.state, institute.country].filter(Boolean).join(', ')}
                  </span>
                </div>
              )}
            </CardContent>
          </Card>

          {institute?.description && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">About</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{institute.description}</p>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Institute Details</CardTitle>
              <CardDescription>
                {editMode ? 'Update your institute information below' : 'View your institute information'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {editMode ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2 space-y-2">
                    <Label htmlFor="name">Institute Name <span className="text-destructive">*</span></Label>
                    <Input id="name" value={form.name || ''} onChange={(e) => updateField('name', e.target.value)} maxLength={200} />
                    {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="shortName">Short Name</Label>
                    <Input id="shortName" value={form.shortName || ''} onChange={(e) => updateField('shortName', e.target.value)} />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" type="email" value={form.email || ''} onChange={(e) => updateField('email', e.target.value)} />
                    {errors.email && <p className="text-sm text-destructive">{errors.email}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone</Label>
                    <Input id="phone" value={form.phone || ''} onChange={(e) => updateField('phone', e.target.value.replace(/\D/g, ''))} />
                    {errors.phone && <p className="text-sm text-destructive">{errors.phone}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="website">Website</Label>
                    <Input id="website" value={form.website || ''} onChange={(e) => updateField('website', e.target.value)} />
                    {errors.website && <p className="text-sm text-destructive">{errors.website}</p>}
                  </div>

                  <div className="md:col-span-2 space-y-2">
                    <Label htmlFor="logo">Logo</Label>
                    <Input id="logo" type="file" accept="image/png,image/jpeg,image/webp" />
                    <p className="text-xs text-muted-foreground">PNG, JPEG, or WEBP. Max 5MB.</p>
                  </div>

                  <div className="md:col-span-2 space-y-2">
                    <Label htmlFor="address">Address</Label>
                    <Input id="address" value={form.address || ''} onChange={(e) => updateField('address', e.target.value)} />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="city">City</Label>
                    <Input id="city" value={form.city || ''} onChange={(e) => updateField('city', e.target.value)} />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="state">State</Label>
                    <Input id="state" value={form.state || ''} onChange={(e) => updateField('state', e.target.value)} />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="country">Country</Label>
                    <Input id="country" value={form.country || ''} onChange={(e) => updateField('country', e.target.value)} />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="postalCode">Postal Code</Label>
                    <Input id="postalCode" value={form.postalCode || ''} onChange={(e) => updateField('postalCode', e.target.value)} />
                  </div>

                  <div className="md:col-span-2 space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <textarea
                      id="description"
                      rows={4}
                      className="flex w-full rounded-sm border border-input bg-background px-3 py-2 text-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                      value={form.description || ''}
                      onChange={(e) => updateField('description', e.target.value)}
                      maxLength={1000}
                    />
                    <div className="flex justify-between">
                      {errors.description && <p className="text-sm text-destructive">{errors.description}</p>}
                      <p className="text-xs text-muted-foreground ml-auto">{form.description?.length || 0}/1000</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="timezone">Timezone</Label>
                    <select
                      id="timezone"
                      className="flex h-9 w-full rounded-sm border border-input bg-background px-3 py-1 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                      value={form.timezone || 'Asia/Kolkata'}
                      onChange={(e) => updateField('timezone', e.target.value)}
                    >
                      {TIMEZONES.map((tz) => (
                        <option key={tz} value={tz}>{tz}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="academicYearStartMonth">Academic Year Start Month</Label>
                    <select
                      id="academicYearStartMonth"
                      className="flex h-9 w-full rounded-sm border border-input bg-background px-3 py-1 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                      value={form.academicYearStartMonth || 6}
                      onChange={(e) => updateField('academicYearStartMonth', parseInt(e.target.value))}
                    >
                      {MONTHS.map((m) => (
                        <option key={m.value} value={m.value}>{m.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                  <div>
                    <Label className="text-muted-foreground text-xs">Institute Name</Label>
                    <p className="text-sm font-medium">{institute?.name}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground text-xs">Short Name</Label>
                    <p className="text-sm font-medium">{institute?.shortName || '-'}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground text-xs">Code</Label>
                    <p className="text-sm font-medium">{institute?.code}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground text-xs">Email</Label>
                    <p className="text-sm font-medium">{institute?.email || '-'}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground text-xs">Phone</Label>
                    <p className="text-sm font-medium">{institute?.phone || '-'}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground text-xs">Website</Label>
                    <p className="text-sm font-medium">{institute?.website || '-'}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground text-xs">Country</Label>
                    <p className="text-sm font-medium">{institute?.country}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground text-xs">Timezone</Label>
                    <p className="text-sm font-medium">{institute?.timezone}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground text-xs">Academic Year Start</Label>
                    <p className="text-sm font-medium">{MONTHS.find((m) => m.value === institute?.academicYearStartMonth)?.label || institute?.academicYearStartMonth}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground text-xs">Postal Code</Label>
                    <p className="text-sm font-medium">{institute?.postalCode || '-'}</p>
                  </div>
                  {institute?.address && (
                    <div className="md:col-span-2">
                      <Label className="text-muted-foreground text-xs">Address</Label>
                      <p className="text-sm font-medium">
                        {[institute.address, institute.city, institute.state].filter(Boolean).join(', ')}
                      </p>
                    </div>
                  )}
                  {institute?.description && (
                    <div className="md:col-span-2">
                      <Label className="text-muted-foreground text-xs">Description</Label>
                      <p className="text-sm text-muted-foreground whitespace-pre-wrap">{institute.description}</p>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
