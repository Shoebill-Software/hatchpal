import { createContext, useContext, useMemo, type ReactNode } from 'react';

import { DEFAULT_LOCALE, type AppLocale } from './locale';
import { createTranslator, type TranslateFn } from './translate';

export type I18nValue = {
  locale: AppLocale;
  t: TranslateFn;
};

const I18nContext = createContext<I18nValue>({ locale: DEFAULT_LOCALE, t: createTranslator(DEFAULT_LOCALE) });

export function I18nProvider({ children, locale }: { children: ReactNode; locale: AppLocale }) {
  const value = useMemo(() => ({ locale, t: createTranslator(locale) }), [locale]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useTranslation(): I18nValue {
  return useContext(I18nContext);
}
