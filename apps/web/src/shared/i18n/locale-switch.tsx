'use client';

import { LocaleSwitch as Switch } from '@/shared/ui';

import { useI18n } from './i18n-provider';

export function LocaleSwitch({ className }: { className?: string }) {
  const { locale, t, setLocale } = useI18n();

  return (
    <Switch
      label={t.header.switchLocale}
      className={className}
      value={locale}
      onChange={setLocale}
    />
  );
}
