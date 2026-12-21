import { Link } from 'react-router-dom';
import { Card, CardContent } from '../../components/ui/card';
import { ShieldCheck, ArrowRight } from 'lucide-react';

export default function LogsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-medium tracking-tight text-foreground">
          Activity Summary
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Raw system and deployment logs are restricted for portal privacy.
        </p>
      </div>

      <Card>
        <CardContent className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#00b090]" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">
                Protected from portal view
              </p>
              <p className="max-w-xl text-sm text-muted-foreground">
                Detailed operational records and technical diagnostics are managed privately by campus IT. Use Platform Status for a high-level view of service availability.
              </p>
            </div>
          </div>

          <Link
            to="/admin/monitoring"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-medium text-primary-foreground transition-colors hover:opacity-90 whitespace-nowrap"
          >
            <span>Open Platform Status</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
