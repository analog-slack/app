import type { Locale } from '@/shared/i18n';
import { Button } from '../Button/Button';
import { cn } from '@/lib/utils';

export function LocaleSwitch({
  label,
  value,
  onChange,
  className,
  disabled,
}: {
  label: string;
  value: Locale;
  onChange: (value: Locale) => void;
  className?: string;
  disabled?: boolean;
}) {
  const next = value === 'ru' ? 'en' : 'ru';
  return (
    <Button
      disabled={disabled}
      onClick={() => onChange(next)}
      aria-label={label}
      variant="ghost"
      className={cn('size-9 px-0 text-xs font-semibold text-muted-foreground', className)}
    >
      {next.toUpperCase()}
    </Button>
  );
}
