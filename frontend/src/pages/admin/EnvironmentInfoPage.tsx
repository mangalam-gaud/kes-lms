import { Link } from 'react-router-dom';
import { Card, CardContent } from '../../components/ui/card';
import { Lock, ArrowRight } from 'lucide-react';

export default function EnvironmentInfoPage() {
  return (
    <div className="space-y-6">
      <div className="border-b border-foreground/15 pb-5 space-y-1.5">
        <p className="editorial-kicker text-brass flex items-center gap-2">
          <span className="inline-block h-px w-5 bg-brass" aria-hidden="true" />
          <span>Configuration · Sealed ledger</span>
        </p>
        <h1 className="font-display text-[30px] font-medium leading-[1.1] tracking-[-0.025em] text-foreground sm:text-[34px]">
          Portal configuration
        </h1>
        <p className="text-[13.5px] text-muted-foreground">
          Environment secrets and internal settings are never exposed in the web interface.
        </p>
      </div>

      <Card className="border-l-2 border-l-brass">
        <CardContent className="flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Lock className="mt-0.5 h-5 w-5 shrink-0 text-brass" />
            <div className="space-y-1">
              <p className="font-display text-[18px] font-medium leading-snug text-foreground">
                Managed securely outside the portal
              </p>
              <p className="max-w-xl text-[13.5px] leading-relaxed text-muted-foreground">
                For security, environment variables and service credentials are hidden from all portal accounts. Contact campus IT if a configuration change is required.
              </p>
            </div>
          </div>

          <Link
            to="/admin/monitoring"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-sm border border-primary bg-primary px-4 text-[12.5px] font-medium text-primary-foreground transition-opacity hover:opacity-90 whitespace-nowrap"
          >
            <span>View Status</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
