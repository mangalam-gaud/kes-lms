import { useRouteError, isRouteErrorResponse, Link } from 'react-router-dom';
import { Button } from '../components/ui/button';

export default function ErrorLayout() {
  const error = useRouteError();

  let title = 'Something went wrong';
  let message = 'An unexpected error occurred. Please try again.';

  if (isRouteErrorResponse(error)) {
    title = `${error.status} ${error.statusText}`;
    if (error.status === 404) {
      message = 'The page you are looking for does not exist.';
    } else if (error.status === 403) {
      message = 'You do not have permission to access this page.';
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="text-center max-w-md">
        <h1 className="text-4xl font-bold text-foreground mb-4">{title}</h1>
        <p className="text-muted-foreground mb-8">{message}</p>
        <div className="flex gap-4 justify-center">
          <Button onClick={() => window.location.reload()}>Try Again</Button>
          <Button variant="outline" asChild>
            <Link to="/">Go Home</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
