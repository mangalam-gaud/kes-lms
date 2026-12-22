import { Link } from 'react-router-dom';
import { Card, CardContent } from '../../components/ui/card';
import { ShieldCheck, ArrowRight } from 'lucide-react';

export default function LogsPage() {
  return (
    <div className="space-y-6">
      <div className="border-b border-foreground/15 pb-5 space-y-1.5">
        <p className="editorial-kicker text-brass flex items-center gap-2">
          <span className="inline-block h-px w-5 bg-brass" aria-hidden="true" />
          <span>System audit · Restricted</span>
        </p>
        <h1 className="font-display text-[30px] font-medium leading-[1.1] tracking-[-0.025em] text-foreground sm:text-[34px]">
          Activity summary
        </h1>
        <p className="text-[13.5px] text-muted-foreground">
          Raw system and deployment logs are restricted for portal privacy.
        </p>
      </div>

      <Card className="border-l-2 border-l-pine-600 dark:border-l-pine-400">
        <CardContent className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-pine-600 dark:text-pine-300" />
            <div className="space-y-1">
              <p className="font-display text-[18px] font-medium leading-snug text-foreground">
                Protected from portal view
              </p>
              <p className="max-w-xl text-[13.5px] leading-relaxed text-muted-foreground">
                Detailed operational records and technical diagnostics are managed privately by campus IT. Use Platform Status for a high-level view of service availability.
              </p>
            </div>
          </div>

          <Link
            to="/admin/monitoring"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-sm border border-primary bg-primary px-4 text-[12.5px] font-medium text-primary-foreground transition-opacity hover:opacity-90 whitespace-nowrap"
          >
            <span>Open Platform Status</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
