import { X } from 'lucide-react';
import type { ComponentProps } from 'react';
import { Alert } from '../Alert/Alert';
import { IconButton } from '../IconButton/IconButton';

export function Toast({
  onDismiss,
  dismissLabel,
  ...props
}: Omit<ComponentProps<typeof Alert>, 'action'> & { onDismiss: () => void; dismissLabel: string }) {
  return (
    <div className="max-w-sm rounded-xl shadow-lg">
      <Alert
        {...props}
        action={
          <IconButton
            className="-my-1.5"
            size="sm"
            label={dismissLabel}
            onClick={() => onDismiss()}
            icon={X}
          />
        }
      />
    </div>
  );
}
