import { Moon, Sun } from 'lucide-react';
import { Button } from '../Button/Button';
import { cn } from '@/lib/utils';

export function ThemeToggle({
  label,
  onToggle,
  className,
  disabled,
}: {
  label: string;
  onToggle: () => void;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <Button
      onClick={() => onToggle()}
      disabled={disabled}
      aria-label={label}
      variant="ghost"
      className={cn('size-9 px-0 text-muted-foreground', className)}
    >
      <Moon className="size-4 dark:hidden" aria-hidden />
      <Sun className="hidden size-4 dark:block" aria-hidden />
    </Button>
  );
}
