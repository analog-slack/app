import { ChevronDown } from 'lucide-react';
import { Button } from '../Button/Button';

export function NewItems({
  label,
  onClick,
  disabled,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <Button className="rounded-full shadow-md" onClick={() => onClick()} disabled={disabled}>
      {label}
      <ChevronDown aria-hidden className="size-4" />
    </Button>
  );
}
