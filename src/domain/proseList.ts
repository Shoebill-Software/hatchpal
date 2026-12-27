import { currentLocale } from '@/i18n/locale';

export function formatProseList(items: readonly string[], locale = currentLocale()): string {
  const labels = items.map((item) => item.trim()).filter((item) => item.length > 0);
  if (labels.length <= 1) {
    return labels[0] ?? '';
  }
  const comma = locale === 'en' && labels.length > 2 ? ',' : '';
  const and = { en: 'and', de: 'und', es: 'y' }[locale];
  return `${labels.slice(0, -1).join(', ')}${comma} ${and} ${labels[labels.length - 1]}`;
}
