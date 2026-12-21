import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Badge } from '../../components/ui/badge';
import { Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

interface TeacherProfile {
  id: string; teacherId: string; firstName: string; lastName: string;
  phone?: string; gender?: string; dateOfBirth?: string;
  qualification?: string; designation?: string; experience?: number;
  availability: string; status: string;
  department?: { name: string };
  user: { email: string; username: string; lastLoginAt?: string };
  subjects: { subject: { name: string; code: string } }[];
  batches: { batch: { name: string } }[];
}

const availabilityOptions = ['AVAILABLE', 'BUSY', 'ON_LEAVE', 'UNAVAILABLE'];

export default function MyProfile() {
  const [profile, setProfile] = useState<TeacherProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [phone, setPhone] = useState('');
  const [availability, setAvailability] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/teachers/profile`, { credentials: 'include' })
      .then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.error); setProfile(j.data); setPhone(j.data.phone || ''); setAvailability(j.data.availability); })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, []);

  async function save() {
    if (!profile) return;
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/teachers/${profile.id}`, {
        method: 'PUT', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phone || null }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error);

      await fetch(`${API_BASE}/teachers/${profile.id}/availability`, {
        method: 'PUT', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ availability }),
      });

      toast.success('Profile updated');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  if (!profile) return <p className="text-center text-muted-foreground py-12">Profile not found</p>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-medium tracking-tight text-foreground">
          My Profile
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          View your assigned subjects, batches, and contact preferences.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>Personal Information</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4">
              <div><Label>Teacher ID</Label><p className="font-medium break-words">{profile.teacherId}</p></div>
              <div><Label>Status</Label><Badge variant={profile.status === 'ACTIVE' ? 'success' : 'secondary'}>{profile.status}</Badge></div>
            </div>
            <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4">
              <div><Label>First Name</Label><p className="break-words">{profile.firstName}</p></div>
              <div><Label>Last Name</Label><p className="break-words">{profile.lastName}</p></div>
            </div>
            <div><Label>Email</Label><p className="break-all">{profile.user.email}</p></div>
            <div><Label>Gender</Label><p>{profile.gender || '-'}</p></div>
            <div><Label>Date of Birth</Label><p>{profile.dateOfBirth ? new Date(profile.dateOfBirth).toLocaleDateString() : '-'}</p></div>
            <div><Label>Last Login</Label><p>{profile.user.lastLoginAt ? new Date(profile.user.lastLoginAt).toLocaleString() : 'Never'}</p></div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Professional Information</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div><Label>Qualification</Label><p>{profile.qualification || '-'}</p></div>
            <div><Label>Designation</Label><p>{profile.designation || '-'}</p></div>
            <div><Label>Experience</Label><p>{profile.experience !== null && profile.experience !== undefined ? `${profile.experience} years` : '-'}</p></div>
            <div><Label>Department</Label><p>{profile.department?.name || '-'}</p></div>
            <div><Label>Assigned Subjects</Label><p>{profile.subjects.length > 0 ? profile.subjects.map((s) => s.subject.name).join(', ') : 'None'}</p></div>
            <div><Label>Assigned Batches</Label><p>{profile.batches.length > 0 ? profile.batches.map((b) => b.batch.name).join(', ') : 'None'}</p></div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Editable Fields</CardTitle></CardHeader>
        <CardContent className="space-y-4 max-w-md">
          <div className="space-y-2">
            <Label htmlFor="phone">Phone Number</Label>
            <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="availability">Availability</Label>
            <select
              id="availability"
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={availability} onChange={(e) => setAvailability(e.target.value)}
            >
              {availabilityOptions.map((a) => (<option key={a} value={a}>{a}</option>))}
            </select>
          </div>
          <Button onClick={save} disabled={saving}>{saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}Save Changes</Button>
        </CardContent>
      </Card>
    </div>
  );
}
