import { cn } from '@/lib/utils';
import { Button } from '../Button/Button';

export function Reaction({
  emoji,
  count,
  label,
  selected = false,
  onChange,
  disabled,
}: {
  emoji: string;
  count: number;
  label: string;
  selected?: boolean;
  onChange: (selected: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <Button
      variant="outline"
      size="sm"
      className={cn(
        'rounded-full px-2.5 text-xs',
        selected && 'border-primary bg-accent text-primary',
      )}
      aria-label={label + ' · ' + count}
      aria-pressed={selected}
      disabled={disabled}
      onClick={() => onChange(!selected)}
    >
      {emoji} {count}
    </Button>
  );
}
