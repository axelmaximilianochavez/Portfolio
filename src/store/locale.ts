import { create } from "zustand";
import { persist } from "zustand/middleware";
import * as z from "zod/mini";
import { LOCALES, type Locale } from "../i18n/messages";
import { savedAs } from "./storage";

type LocaleState = { locale: Locale };

const LocaleCode = z.enum(LOCALES);
const Saved = z.object({ locale: LocaleCode });

/**
 * The browser's language, matched on the main part only, so "es-419" and
 * "es-MX" both get Spanish. English if none match.
 */
function browserLocale(): Locale {
  for (const tag of navigator.languages ?? [navigator.language]) {
    const result = LocaleCode.safeParse(tag.split("-")[0]?.toLowerCase());
    if (result.success) return result.data;
  }
  return "en";
}

/**
 * The site language. A first visit follows the browser. A language picked by
 * hand is saved, so it wins over the browser next time.
 */
export const useLocale = create<LocaleState>()(
  persist(() => ({ locale: browserLocale() }), savedAs<LocaleState>("locale", Saved)),
);

export function setLocale(locale: Locale): void {
  useLocale.setState({ locale });
}
