import { BrandLogoMark } from './BrandLogo';

interface PageLoaderProps {
  message?: string;
}

export default function PageLoader({ message = 'Opening register…' }: PageLoaderProps) {
  return (
    <div className="flex min-h-[320px] flex-col items-center justify-center gap-4">
      <BrandLogoMark className="h-9 w-9 animate-pulse" />
      <p className="editorial-kicker text-muted-foreground">{message}</p>
    </div>
  );
}
