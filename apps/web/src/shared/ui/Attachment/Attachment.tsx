import { FileText } from 'lucide-react';
import type { ReactNode } from 'react';
import { InlineError } from '../InlineError/InlineError';
import { Progress } from '../Progress/Progress';

export function Attachment({
  name,
  details,
  progress,
  error,
  action,
}: {
  name: string;
  details: string;
  progress?: number;
  error?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex min-h-[74px] items-center gap-3 rounded-xl border bg-card p-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-secondary text-secondary-foreground">
        <FileText aria-hidden className="size-5" />
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        <p className="truncate text-sm font-medium">{name}</p>
        <p className="text-xs text-muted-foreground">{details}</p>
        {error ? (
          <InlineError>{error}</InlineError>
        ) : (
          progress !== undefined && <Progress label={name} value={progress} />
        )}
      </div>
      {action}
    </div>
  );
}
