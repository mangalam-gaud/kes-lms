import { useRouteError, isRouteErrorResponse, Link } from 'react-router-dom';
import BrandLogo from '@/components/common/BrandLogo';
import { Button } from '@/components/ui/button';

export default function ErrorLayout() {
  const error = useRouteError();

  let title = 'Something went wrong';
  let message = 'An unexpected error occurred. Please try again or return to the portal home page.';

  if (isRouteErrorResponse(error)) {
    title = error.status === 404 ? 'Page not found' : `${error.status} ${error.statusText}`;
    if (error.status === 404) {
      message = 'The page you requested could not be found in KES Shroff LMS.';
    } else if (error.status === 403) {
      message = 'You do not have permission to view this page.';
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 py-12 text-foreground">
      <div className="w-full max-w-md space-y-6 text-center">
        <div className="flex justify-center">
          <BrandLogo size="sm" />
        </div>
        <div className="space-y-2 border-y border-border py-8">
          <h1 className="font-display text-3xl font-semibold tracking-[-0.025em] text-foreground">
            {title}
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">{message}</p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button onClick={() => window.location.reload()}>Try again</Button>
          <Button variant="outline" asChild>
            <Link to="/">Return home</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
