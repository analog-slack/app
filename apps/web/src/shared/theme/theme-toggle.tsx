'use client';

import { ThemeToggle as Toggle } from '@/shared/ui';

import { useI18n } from '@/shared/i18n';

import { THEME_STORAGE_KEY } from './theme-script';

export function ThemeToggle({ className }: { className?: string }) {
  const { t } = useI18n();

  const toggle = () => {
    const isDark = document.documentElement.classList.toggle('dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // localStorage недоступен: тема просто не запомнится
    }
  };

  return <Toggle label={t.header.toggleTheme} className={className} onToggle={toggle} />;
}
