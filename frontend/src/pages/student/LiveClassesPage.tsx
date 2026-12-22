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
      <div className="flex justify-center py-12">
        <Loader2 className="h-7 w-7 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-semibold tracking-[-0.02em] text-foreground">
        Live Classes
      </h1>

      {lectures.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No live classes currently.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {lectures.map((l) => (
            <Card key={l.id}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="min-w-0 font-display text-base sm:text-lg">{l.title}</CardTitle>
                  <Badge variant="destructive" className="shrink-0">
                    Live
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="mb-4 space-y-1 text-sm">
                  <p>
                    <span className="text-muted-foreground">Subject:</span> {l.subject.name} ({l.subject.code})
                  </p>
                  <p>
                    <span className="text-muted-foreground">Faculty:</span> {l.teacher.firstName}{' '}
                    {l.teacher.lastName}
                  </p>
                  <p>
                    <span className="text-muted-foreground">Batch:</span> {l.batch.name}
                  </p>
                  {l.joinCode && (
                    <p>
                      <span className="text-muted-foreground">Join code:</span>{' '}
                      <span className="font-mono tabular-nums">{l.joinCode}</span>
                    </p>
                  )}
                </div>
                <Button size="sm" asChild>
                  <Link to={`/student/live/${l.id}`}>
                    <Video className="mr-1.5 h-4 w-4" /> Join class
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
