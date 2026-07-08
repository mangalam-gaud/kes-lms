import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

interface Subject {
  id: string; name: string; code: string; credits?: number;
  course?: { name: string }; semester?: { name: string };
}

export default function AssignedSubjects() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_BASE}/teachers/profile`, { credentials: 'include' })
      .then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.error); setSubjects(j.data.subjects.map((s: any) => s.subject)); })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">My Subjects</h1>
      {subjects.length === 0 ? (
        <Card><CardContent className="py-8 text-center text-muted-foreground">No subjects assigned</CardContent></Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {subjects.map((s) => (
            <Card key={s.id}>
              <CardHeader><CardTitle className="text-lg">{s.name}</CardTitle></CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Code</span><Badge variant="secondary">{s.code}</Badge></div>
                {s.credits && <div className="flex justify-between"><span className="text-muted-foreground">Credits</span><span>{s.credits}</span></div>}
                {s.course && <div className="flex justify-between"><span className="text-muted-foreground">Course</span><span>{s.course.name}</span></div>}
                {s.semester && <div className="flex justify-between"><span className="text-muted-foreground">Semester</span><span>{s.semester.name}</span></div>}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
