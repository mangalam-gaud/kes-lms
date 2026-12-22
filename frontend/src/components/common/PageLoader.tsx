import { Loader2 } from 'lucide-react';

interface PageLoaderProps {
  message?: string;
}

export default function PageLoader({ message = 'Loading...' }: PageLoaderProps) {
  return (
    <div className="flex min-h-[320px] flex-col items-center justify-center gap-3">
      <Loader2 className="h-5 w-5 animate-spin text-primary" />
      <p className="text-[13px] text-muted-foreground">{message}</p>
    </div>
  );
}
