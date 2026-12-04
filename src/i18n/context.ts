import { createContext, useContext } from "react";
import type { Locale, TranslationKey } from "./messages";

export type I18n = {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: (key: TranslationKey) => string;
};

/**
 * Split out of `I18nProvider.tsx` so that file exports a component and nothing
 * else — a module that mixes components with plain values loses Fast Refresh and
 * full-reloads the whole app (and with it the WebGL context) on every edit.
 */
export const I18nContext = createContext<I18n | null>(null);

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside <I18nProvider>");
  return ctx;
}
