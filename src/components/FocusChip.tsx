import { useEffect, useSyncExternalStore } from "react";
import { useI18n } from "@/i18n/context";
import { TOUCH } from "@/lib/device";
import { clearFocus, getFocus, subscribeFocus } from "@/scene/cameraFocus";

/**
 * The bar that appears while the camera is parked on a point of interest.
 *
 * It does three jobs, all of which exist because focusing hides the page:
 * it names what you're looking at, it's the way back on a touch screen (where
 * there is no Escape), and its effect is what fades the DOM content out — the
 * text columns sit over the middle of the canvas, and half the scene points are
 * behind them.
 */
export function FocusChip() {
  const focus = useSyncExternalStore(subscribeFocus, getFocus, () => null);
  const { t } = useI18n();

  useEffect(() => {
    if (!focus) return;

    document.documentElement.dataset.sceneFocus = "true";

    // Escape leaves the tour, but only ever dismisses ONE layer: with the
    // palette open on top, its own Escape closes the palette and this must not
    // also fire and drop the shot the user just chose.
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (document.documentElement.dataset.paletteOpen) return;
      clearFocus();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      delete document.documentElement.dataset.sceneFocus;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [focus]);

  if (!focus) return null;

  return (
    // aria-live so a screen-reader user who triggered this from the palette
    // hears what changed — the visual change is the entire feedback otherwise.
    <div className="focus-chip" role="status" aria-live="polite">
      <span className="focus-chip__label">{t(`poi.${focus.id}`)}</span>
      {/* Touch screens have no Esc key. */}
      <button type="button" className="focus-chip__exit" onClick={() => clearFocus()}>
        {t(TOUCH ? "focus.back" : "focus.exit")}
      </button>
    </div>
  );
}
