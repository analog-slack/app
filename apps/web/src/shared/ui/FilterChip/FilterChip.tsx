import { X } from 'lucide-react';
import { Button } from '../Button/Button';

export function FilterChip({
  label,
  removeLabel,
  onRemove,
  disabled,
}: {
  label: string;
  removeLabel: string;
  onRemove: () => void;
  disabled?: boolean;
}) {
  return (
    <Button
      size="sm"
      variant="secondary"
      className="rounded-full"
      aria-label={removeLabel}
      disabled={disabled}
      onClick={() => onRemove()}
    >
      {label}
      <X className="size-3.5" aria-hidden />
    </Button>
  );
}
