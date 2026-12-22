import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Loader2, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import { cn } from '@/lib/utils';
import PageLoader from '@/components/common/PageLoader';
import { DashboardHero } from '@/components/dashboard/DashboardPrimitives';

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

  if (loading) return <PageLoader message="Loading availability status..." />;
  if (!profile) return <p className="py-12 text-center font-mono text-xs text-muted-foreground">Profile not found</p>;

  return (
    <div className="space-y-6">
      <DashboardHero
        eyebrow="Faculty schedule"
        title="My Availability"
        description="Declare your current teaching availability for timetabling and coordination."
      />

      <Card>
        <CardHeader className="border-b border-border pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="editorial-kicker text-brass">Current status</p>
              <CardTitle className="mt-1">
                {profile.firstName} {profile.lastName}
              </CardTitle>
            </div>
            <Badge variant={STATUS_MAP[selected]?.variant || 'default'} className="shrink-0 px-3 py-1 text-[11px]">
              {STATUS_MAP[selected]?.label || selected}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="pt-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {Object.entries(STATUS_MAP).map(([key, val]) => {
              const isSelected = selected === key;
              return (
                <button
                  key={key}
                  type="button"
                  disabled={saving}
                  aria-pressed={isSelected}
                  onClick={() => !saving && updateAvailability(key)}
                  className={cn(
                    'flex flex-col items-start justify-between gap-3 rounded-sm border p-4 text-left transition-colors disabled:opacity-60',
                    isSelected
                      ? 'border-primary border-t-2 border-t-brass bg-primary-soft/45'
                      : 'border-border bg-card hover:border-foreground/30 hover:bg-secondary/50'
                  )}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <Badge variant={val.variant}>{val.label}</Badge>
                    {saving && isSelected ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                    ) : isSelected ? (
                      <Check className="h-3.5 w-3.5 text-brass" />
                    ) : null}
                  </div>
                  <p className="text-[12.5px] leading-relaxed text-muted-foreground">{val.desc}</p>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
