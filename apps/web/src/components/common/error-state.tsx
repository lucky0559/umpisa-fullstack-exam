import { ShieldAlert, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/api-client';

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const status = error instanceof ApiError ? error.status : undefined;
  const Icon = status === 403 ? ShieldAlert : TriangleAlert;
  const title =
    status === 403
      ? "You don't have access to this page"
      : status === 404
        ? 'Not found'
        : error instanceof Error
          ? error.message
          : 'Something went wrong';
  const showRetry = onRetry && status !== 403 && status !== 404;

  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-2 rounded-lg border px-6 py-12 text-center"
    >
      <Icon aria-hidden className="size-8 text-muted-foreground" />
      <h2 className="text-lg font-medium">{title}</h2>
      {status === 403 && (
        <p className="text-sm text-muted-foreground">Ask an admin if you think you should.</p>
      )}
      {showRetry && (
        <Button variant="outline" onClick={onRetry} className="mt-2">
          Retry
        </Button>
      )}
    </div>
  );
}
