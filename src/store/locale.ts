import { create } from "zustand";
import { persist } from "zustand/middleware";
import { LOCALES, type Locale } from "@/i18n/messages";
import { savedAs, savedField } from "./storage";

type LocaleState = { locale: Locale };

function isLocale(value: unknown): value is Locale {
  return (LOCALES as readonly unknown[]).includes(value);
}

/**
 * The browser's language, matched on the main part only, so "es-419" and
 * "es-MX" both get Spanish. English if none match.
 */
function browserLocale(): Locale {
  for (const tag of navigator.languages ?? [navigator.language]) {
    const code = tag.split("-")[0]?.toLowerCase();
    if (isLocale(code)) return code;
  }
  return "en";
}

/**
 * The site language. A first visit follows the browser. A language picked by
 * hand is saved, so it wins over the browser next time.
 */
export const useLocale = create<LocaleState>()(
  persist(
    () => ({ locale: browserLocale() }),
    savedAs<LocaleState>("locale", (saved) => {
      const locale = savedField(saved, "locale");
      return isLocale(locale) ? { locale } : null;
    }),
  ),
);

export function setLocale(locale: Locale): void {
  useLocale.setState({ locale });
}
