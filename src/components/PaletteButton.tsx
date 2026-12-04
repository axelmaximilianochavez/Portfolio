import { useEffect, useState } from "react";
import { useI18n } from "../i18n/context";
import { palette } from "./paletteStore";

/**
 * Detects a physical keyboard by proxy: no hover, coarse pointer.
 *
 * A ⌘K badge is useless on a phone, but the palette itself is not — it's the
 * fastest way around the site and the only way to reach the scene tour on touch.
 * So the button is always rendered; only the shortcut hint is conditional.
 */
function usePointerIsCoarse() {
  const [coarse, setCoarse] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(hover: none) and (pointer: coarse)");
    setCoarse(query.matches);
    const onChange = (event: MediaQueryListEvent) => setCoarse(event.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  return coarse;
}

export function PaletteButton() {
  const { t } = useI18n();
  const coarse = usePointerIsCoarse();
  const [isApple, setIsApple] = useState(true);

  // `navigator.platform` is deprecated but still the only broadly available
  // signal here; the fallback is a Ctrl badge, which is merely wrong-looking on
  // a Mac rather than broken.
  useEffect(() => {
    setIsApple(/Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent));
  }, []);

  return (
    <button
      type="button"
      className="palette-button"
      onClick={() => palette.open()}
      aria-label={t("palette.open")}
      aria-keyshortcuts="Meta+K Control+K"
    >
      <svg
        className="palette-button__glyph"
        viewBox="0 0 16 16"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="7" cy="7" r="4.4" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <path d="M10.4 10.4 14 14" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
      {!coarse && (
        <kbd className="palette-button__keys" aria-hidden="true">
          {isApple ? "⌘" : "Ctrl "}K
        </kbd>
      )}
    </button>
  );
}
