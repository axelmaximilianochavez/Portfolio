import { useI18n } from "../i18n/context";
import { LOCALES, LOCALE_LABELS, LOCALE_NAMES } from "../i18n/messages";

/**
 * Language switcher in the nav.
 *
 * A visible segmented control rather than a dropdown: there are only three
 * options, and a `<select>` would hide the fact that the site is translated at
 * all behind a click.
 *
 * Marked up as a radiogroup with `aria-checked` rather than three toggle buttons,
 * because the options are mutually exclusive — that's what tells a screen reader
 * one of the three is selected instead of announcing three independent toggles.
 */
export function LanguageSwitcher() {
  const { locale, setLocale, t } = useI18n();

  return (
    <div className="lang" role="radiogroup" aria-label={t("lang.label")}>
      {LOCALES.map((code) => (
        <button
          key={code}
          type="button"
          role="radio"
          aria-checked={code === locale}
          // The visible label is an abbreviation, so the accessible name has to
          // carry the full language name.
          aria-label={LOCALE_LABELS[code]}
          className="lang__option"
          onClick={() => setLocale(code)}
        >
          {LOCALE_NAMES[code]}
        </button>
      ))}
    </div>
  );
}
