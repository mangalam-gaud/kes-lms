import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

const STATUS_MAP: Record<string, { label: string; variant: 'success' | 'destructive' | 'warning' | 'secondary'; desc: string }> = {
  AVAILABLE: { label: 'Available', variant: 'success', desc: 'Ready to take classes and assignments' },
  BUSY: { label: 'Busy', variant: 'destructive', desc: 'Currently occupied with other duties' },
  ON_LEAVE: { label: 'On Leave', variant: 'warning', desc: 'On approved leave' },
  UNAVAILABLE: { label: 'Unavailable', variant: 'secondary', desc: 'Not available for teaching' },
};

export default function AvailabilityPage() {
  const [profile, setProfile] = useState<{ id: string; firstName: string; lastName: string; availability: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/teachers/profile`, { credentials: 'include' })
      .then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.error); setProfile(j.data); setSelected(j.data.availability); })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, []);

  async function updateAvailability(status: string) {
    if (!profile) return;
    setSaving(true);
    try {
      await fetch(`${API_BASE}/teachers/${profile.id}/availability`, {
        method: 'PUT', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ availability: status }),
      });
      setSelected(status);
      toast.success('Availability updated');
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
      <h1 className="text-2xl font-bold">My Availability</h1>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <CardTitle>Current Status</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">{profile.firstName} {profile.lastName}</p>
            </div>
            <Badge variant={STATUS_MAP[selected]?.variant || 'default'} className="shrink-0 text-sm px-3 py-1">{STATUS_MAP[selected]?.label || selected}</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
            {Object.entries(STATUS_MAP).map(([key, val]) => (
              <Card
                key={key}
                className={`cursor-pointer border-2 transition-all ${selected === key ? 'border-primary' : 'border-muted hover:border-muted-foreground/30'}`}
                onClick={() => !saving && updateAvailability(key)}
              >
                <CardContent className="p-4 text-center space-y-2">
                  <Badge variant={val.variant} className="text-xs">{val.label}</Badge>
                  <p className="text-xs text-muted-foreground">{val.desc}</p>
                  {saving && selected === key && <Loader2 className="mx-auto h-4 w-4 animate-spin" />}
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
