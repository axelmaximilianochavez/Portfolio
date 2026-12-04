import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { I18nContext, type I18n } from "./context";
import { LOCALES, messages, type Locale } from "./messages";

const STORAGE_KEY = "locale";

function isLocale(value: string | null): value is Locale {
  return value !== null && (LOCALES as readonly string[]).includes(value);
}

/**
 * Initial locale: a previous explicit choice wins over browser preference, since
 * someone who picked a language shouldn't be overridden by their OS settings on
 * the next visit.
 *
 * `navigator.languages` is checked in order and matched on the primary subtag
 * only — "es-419" and "es-MX" should both land on Spanish.
 */
function detectLocale(): Locale {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (isLocale(stored)) return stored;
  } catch {
    // Private browsing can throw on localStorage access; preference detection
    // isn't worth failing the render over.
  }

  for (const tag of navigator.languages ?? [navigator.language]) {
    const primary = tag.split("-")[0]?.toLowerCase();
    if (isLocale(primary)) return primary;
  }

  return "en";
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(detectLocale);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Non-fatal — the choice just won't survive a reload.
    }
  }, []);

  // `lang` on <html> is not cosmetic: it drives screen-reader pronunciation, the
  // browser's offer to translate, and the `html[lang]` CSS rules that relax
  // Latin-tuned letter-spacing for Japanese.
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  // The title and description used to be set here. They now live in
  // components/DocumentMeta.tsx, because they depend on the ROUTE as well as the
  // locale and this provider cannot see the route — two effects writing the same
  // two tags meant a language switch reset a per-page title to the site's.

  const value = useMemo<I18n>(
    () => ({
      locale,
      setLocale,
      t: (key) => messages[locale][key],
    }),
    [locale, setLocale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
