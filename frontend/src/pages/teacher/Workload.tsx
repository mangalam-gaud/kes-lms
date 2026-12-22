import { useState, useEffect } from 'react';
import { Card, CardContent } from '../../components/ui/card';
import { Loader2, BookOpen, Users, Calendar, Clock } from 'lucide-react';
import toast from 'react-hot-toast';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

interface WorkloadData {
  subjectCount: number;
  batchCount: number;
  todayLectures: number;
  upcomingLectures: number;
}

export default function Workload() {
  const [workload, setWorkload] = useState<WorkloadData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_BASE}/teachers/profile`, { credentials: 'include' })
      .then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.error); return j.data; })
      .then(async (profile) => {
        const res = await fetch(`${API_BASE}/teachers/${profile.id}/workload`, { credentials: 'include' });
        const j = await res.json();
        if (!res.ok) throw new Error(j.error);
        setWorkload(j.data);
      })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  if (!workload) return <p className="text-center text-muted-foreground py-12">No data available</p>;

  const items = [
    { label: 'Assigned Subjects', value: workload.subjectCount, icon: BookOpen, color: 'text-harbour-600 dark:text-harbour-300' },
    { label: 'Assigned Batches', value: workload.batchCount, icon: Users, color: 'text-pine-600 dark:text-pine-400' },
    { label: "Today's Classes", value: workload.todayLectures, icon: Calendar, color: 'text-foreground' },
    { label: 'Upcoming Classes', value: workload.upcomingLectures, icon: Clock, color: 'text-brass-600 dark:text-brass-300' },
  ];

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-medium tracking-tight">Workload Summary</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {items.map((item) => (
          <Card key={item.label}>
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className={`p-3 rounded-md bg-secondary ${item.color}`}>
                  <item.icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-display text-3xl font-medium tabular-nums">{item.value}</p>
                  <p className="text-sm text-muted-foreground">{item.label}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
