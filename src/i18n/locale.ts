export const LANGUAGES = {
  en: 'English',
  de: 'Deutsch',
  es: 'Español',
} as const;

export type AppLocale = keyof typeof LANGUAGES;
export const DEFAULT_LOCALE: AppLocale = 'en';

export function isAppLocale(value: unknown): value is AppLocale {
  return typeof value === 'string' && Object.hasOwn(LANGUAGES, value);
}

// Non-React callers (widget, alerts and formatters) read the same preference
// without importing native storage into the simulation or its tests.
let readLocale: () => AppLocale | null = () => null;

export function registerLocaleReader(reader: typeof readLocale) {
  readLocale = reader;
}

export function currentLocale(): AppLocale {
  return readLocale() ?? DEFAULT_LOCALE;
}
