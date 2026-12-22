import { useRouteError, isRouteErrorResponse, Link } from 'react-router-dom';
import BrandLogo from '@/components/common/BrandLogo';
import { Button } from '@/components/ui/button';

export default function ErrorLayout() {
  const error = useRouteError();

  let code = 'ERR';
  let title = 'Something went wrong';
  let message = 'An unexpected error occurred. Please try again or return to the main index.';

  if (isRouteErrorResponse(error)) {
    code = String(error.status);
    title = error.status === 404 ? 'Page not found' : `${error.statusText || 'Request failed'}`;
    if (error.status === 404) {
      message = 'The requested folio could not be located in the K.E.S. Shroff College portal.';
    } else if (error.status === 403) {
      message = 'Your current account does not hold permission to view this section.';
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 py-12 text-foreground">
      <div className="w-full max-w-md space-y-6 text-center">
        <div className="flex justify-center">
          <BrandLogo size="md" subtitle="Mumbai" />
        </div>
        <div className="space-y-3 border-y border-foreground/15 py-10">
          <p className="editorial-kicker text-brass">Reference {code}</p>
          <h1 className="font-display text-[36px] font-medium leading-tight tracking-[-0.025em] text-foreground">
            {title}
          </h1>
          <p className="text-[14px] leading-relaxed text-muted-foreground">{message}</p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button onClick={() => window.location.reload()}>Reload page</Button>
          <Button variant="outline" asChild>
            <Link to="/">Return home</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
