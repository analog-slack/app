import type { Locale } from '@/shared/i18n';

const FILE_SIZE_UNITS: Record<Locale, readonly [string, string, string, string]> = {
  ru: ['Б', 'КБ', 'МБ', 'ГБ'],
  en: ['B', 'KB', 'MB', 'GB'],
};

export function formatFileSize(bytes: number, locale: Locale): string {
  const units = FILE_SIZE_UNITS[locale];
  let value = Number.isFinite(bytes) ? Math.max(0, bytes) : 0;
  let unitIndex = 0;

  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }

  const formatted = new Intl.NumberFormat(locale, {
    maximumFractionDigits: unitIndex === 0 ? 0 : 1,
  }).format(value);

  return `${formatted} ${units[unitIndex]}`;
}
