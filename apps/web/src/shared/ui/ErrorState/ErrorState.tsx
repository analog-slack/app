import { Card } from '../Card/Card';
import { InlineError } from '../InlineError/InlineError';
import { Button } from '../Button/Button';

export function ErrorState({
  message,
  retryLabel,
  onRetry,
  loading,
  disabled,
}: {
  message: string;
  retryLabel: string;
  onRetry: () => void;
  loading?: boolean;
  disabled?: boolean;
}) {
  return (
    <Card className="space-y-3">
      <InlineError>{message}</InlineError>
      <Button variant="outline" disabled={disabled} loading={loading} onClick={() => onRetry()}>
        {retryLabel}
      </Button>
    </Card>
  );
}
