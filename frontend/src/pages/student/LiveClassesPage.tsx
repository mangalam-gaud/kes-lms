import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Loader2, Video } from 'lucide-react';
import toast from 'react-hot-toast';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

interface Lecture {
  id: string;
  title: string;
  status: string;
  scheduledAt: string;
  joinCode?: string;
  subject: { name: string; code: string };
  teacher: { firstName: string; lastName: string };
  batch: { name: string };
}

export default function LiveClassesPage() {
  const [lectures, setLectures] = useState<Lecture[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams({ status: 'LIVE', limit: '50' });
    fetch(`${API_BASE}/lectures?${params.toString()}`, { credentials: 'include' })
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error);
        setLectures(j.data || []);
      })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-16">
        <Loader2 className="h-6 w-6 animate-spin text-brass" />
        <p className="editorial-kicker text-muted-foreground">Checking active classrooms</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="space-y-1.5 border-b border-foreground/15 pb-5">
        <p className="editorial-kicker flex items-center gap-2 text-brass">
          <span className="inline-block h-px w-5 bg-brass" aria-hidden="true" />
          <span>Lecture halls</span>
        </p>
        <h1 className="font-display text-[30px] font-medium leading-[1.08] tracking-[-0.025em] text-foreground sm:text-[34px]">
          Live Classes
        </h1>
        <p className="text-[13.5px] text-muted-foreground">
          Active broadcast sessions open for your enrolled batch.
        </p>
      </div>

      {lectures.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-2 py-14 text-center sm:py-16">
            <Video className="h-7 w-7 text-muted-foreground/50" />
            <p className="font-display text-[19px] font-medium text-foreground">No classes in session</p>
            <p className="max-w-sm text-[13px] text-muted-foreground">
              Active lectures will appear here as soon as faculty begin a live broadcast.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {lectures.map((l) => (
            <Card key={l.id}>
              <CardHeader className="border-b border-border pb-4">
                <div className="flex items-start justify-between gap-3">
                  <CardTitle className="min-w-0 font-display text-[20px] font-medium leading-snug text-foreground">
                    {l.title}
                  </CardTitle>
                  <Badge variant="destructive" className="shrink-0">
                    Live
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="pt-4 sm:pt-4">
                <dl className="mb-5 divide-y divide-border/70 text-[13px]">
                  <div className="flex items-center justify-between gap-3 py-2 first:pt-0">
                    <dt className="editorial-kicker text-muted-foreground">Subject</dt>
                    <dd className="text-right font-medium text-foreground">
                      {l.subject.name} <span className="font-mono text-[11px] text-muted-foreground">({l.subject.code})</span>
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-2">
                    <dt className="editorial-kicker text-muted-foreground">Faculty</dt>
                    <dd className="text-right text-foreground">
                      {l.teacher.firstName} {l.teacher.lastName}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-2">
                    <dt className="editorial-kicker text-muted-foreground">Batch</dt>
                    <dd className="text-right text-foreground">{l.batch.name}</dd>
                  </div>
                  {l.joinCode && (
                    <div className="flex items-center justify-between gap-3 py-2">
                      <dt className="editorial-kicker text-muted-foreground">Join code</dt>
                      <dd className="rounded-sm border border-border bg-secondary/60 px-2 py-0.5 font-mono text-[12px] font-medium tabular-nums text-foreground">
                        {l.joinCode}
                      </dd>
                    </div>
                  )}
                </dl>
                <Button size="sm" asChild>
                  <Link to={`/student/live/${l.id}`}>
                    <Video className="h-3.5 w-3.5" />
                    <span>Enter classroom</span>
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
