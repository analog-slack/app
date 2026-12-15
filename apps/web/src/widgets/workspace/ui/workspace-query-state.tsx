import { useI18n } from '@/shared/i18n';
import { Card, ErrorState, Skeleton } from '@/shared/ui';

export function WorkspaceQueryState({ error, onRetry }: { error: boolean; onRetry: () => void }) {
  const { t } = useI18n();
  if (error)
    return (
      <ErrorState message={t.workspaces.errors.load} retryLabel={t.auth.retry} onRetry={onRetry} />
    );
  return (
    <Card role="status" className="space-y-3">
      <span className="sr-only">{t.workspaces.loading}</span>
      <Skeleton className="w-1/2" />
      <Skeleton className="h-4 w-3/4" />
    </Card>
  );
}
