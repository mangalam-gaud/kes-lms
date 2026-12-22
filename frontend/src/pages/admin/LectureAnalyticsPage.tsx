import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Loader2, BookOpen, Calendar, CheckCircle, XCircle, BarChart3, Clock, Video } from 'lucide-react';
import toast from 'react-hot-toast';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

interface Analytics {
  totalLectures: number;
  todayLectures: number;
  upcomingLectures: number;
  completedLectures: number;
  cancelledLectures: number;
  averageDuration: number;
  recordingsAvailable: number;
}

export default function LectureAnalyticsPage() {
  const [data, setData] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_BASE}/lectures/analytics`, { credentials: 'include' })
      .then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.error); setData(j.data); })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  if (!data) return <p className="text-muted-foreground">Failed to load analytics</p>;

  const cards = [
    { title: 'Total Lectures', value: data.totalLectures, icon: BookOpen, color: 'text-harbour-600 dark:text-harbour-300' },
    { title: "Today's Lectures", value: data.todayLectures, icon: Calendar, color: 'text-pine-600 dark:text-pine-400' },
    { title: 'Upcoming', value: data.upcomingLectures, icon: BarChart3, color: 'text-brass-600 dark:text-brass-300' },
    { title: 'Completed', value: data.completedLectures, icon: CheckCircle, color: 'text-pine-600 dark:text-pine-400' },
    { title: 'Cancelled', value: data.cancelledLectures, icon: XCircle, color: 'text-oxblood-600 dark:text-oxblood-300' },
    { title: 'Avg Duration', value: `${Math.round(data.averageDuration)} min`, icon: Clock, color: 'text-muted-foreground' },
    { title: 'Recordings', value: data.recordingsAvailable, icon: Video, color: 'text-primary' },
  ];

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-medium tracking-tight">Lecture Analytics</h1>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {cards.map((c) => (
          <Card key={c.title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">{c.title}</CardTitle>
              <c.icon className={`h-4 w-4 ${c.color}`} />
            </CardHeader>
            <CardContent>
              <div className="font-display text-2xl font-medium tabular-nums">{c.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
