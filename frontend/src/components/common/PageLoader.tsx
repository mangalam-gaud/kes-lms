import { Loader2 } from 'lucide-react';

interface PageLoaderProps {
  message?: string;
}

export default function PageLoader({ message = 'Loading...' }: PageLoaderProps) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[360px] gap-3">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-card">
        <Loader2 className="h-5 w-5 animate-spin text-brand-400" />
      </div>
      <p className="text-sm text-muted-foreground">{message}</p>
    </div>
  );
}
