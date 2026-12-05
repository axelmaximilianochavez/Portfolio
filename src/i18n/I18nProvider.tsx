import { useEffect, useMemo, type ReactNode } from "react";
import { setLocale, useLocale } from "../store/locale";
import { I18nContext, type I18n } from "./context";
import { messages } from "./messages";

/** Gives every page the language and `t`. The choice itself is in store/locale.ts. */
export function I18nProvider({ children }: { children: ReactNode }) {
  const locale = useLocale((state) => state.locale);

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
    [locale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
