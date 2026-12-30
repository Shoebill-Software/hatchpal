import { de } from './de';
import { en, type TranslationKey } from './en';
import { es } from './es';
import { currentLocale, type AppLocale } from './locale';

export type { TranslationKey } from './en';

export type TranslationParams = Record<string, string | number>;

export type TranslateFn = (key: TranslationKey, params?: TranslationParams) => string;

const dictionaries = { en, de, es };

export function translate(key: TranslationKey, params?: TranslationParams, locale = currentLocale()): string {
  const template = dictionaries[locale][key] ?? dictionaries.en[key] ?? key;
  if (!params) {
    return template;
  }

  return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (_match, name: string) => {
    const value = params[name];
    return value === undefined ? '' : String(value);
  });
}

export function createTranslator(locale: AppLocale = currentLocale()): TranslateFn {
  return (key, params) => translate(key, params, locale);
}
